/*
 * Copyright (C) 2020 Graylog, Inc.
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the Server Side Public License, version 1,
 * as published by MongoDB, Inc.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
 * Server Side Public License for more details.
 *
 * You should have received a copy of the Server Side Public License
 * along with this program. If not, see
 * <http://www.mongodb.com/licensing/server-side-public-license>.
 */
package org.graylog.plugins.pipelineprocessor.rulebuilder.parser;

import freemarker.template.Configuration;
import freemarker.template.Template;
import freemarker.template.TemplateNotFoundException;
import org.apache.commons.lang3.StringUtils;
import org.apache.commons.text.StringEscapeUtils;
import org.graylog.plugins.pipelineprocessor.ast.functions.FunctionDescriptor;
import org.graylog.plugins.pipelineprocessor.ast.functions.ParameterDescriptor;
import org.graylog.plugins.pipelineprocessor.rulebuilder.RuleBuilderStep;

import java.io.StringWriter;
import java.util.HashMap;
import java.util.Map;
import java.util.Objects;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

import static org.graylog2.shared.utilities.StringUtils.f;

public class ParserUtil {

    // Plain identifiers of the rule language grammar. Backtick-quoted identifiers are not accepted.
    private static final Pattern IDENTIFIER = Pattern.compile("[a-zA-Z_][a-zA-Z0-9_]*");

    /**
     * Rule builder steps are converted to rule source by string concatenation. Every value that does not come from a
     * fixed template must be checked, otherwise a value can end the surrounding expression and add rule code that the
     * rule builder does not offer.
     */
    static String requireIdentifier(String value, String description) {
        if (value == null || !IDENTIFIER.matcher(value).matches()) {
            throw new IllegalArgumentException(f("Invalid %s <%s>: must start with a letter or underscore and contain only letters, digits and underscores",
                    description, value));
        }
        return value;
    }

    /**
     * Fragment string parameters are put between double quotes as they are, without escaping. Escaping them now would
     * change the meaning of existing values that already contain escape sequences, so we only accept values that form
     * exactly one string literal of the rule language grammar (see {@code String} and {@code EscapeSequence} in
     * RuleLang.g4).
     */
    static boolean isValidStringLiteralContent(String value) {
        final int length = value.length();
        for (int i = 0; i < length; i++) {
            final char c = value.charAt(i);
            if (c == '"') {
                return false;
            }
            if (c != '\\') {
                continue;
            }
            if (++i >= length) {
                return false;
            }
            final char escaped = value.charAt(i);
            // Octal escapes: digits following the first one are either part of the escape or plain characters.
            if ("btnfr\"'\\".indexOf(escaped) >= 0 || (escaped >= '0' && escaped <= '7')) {
                continue;
            }
            if (escaped == 'u' && i + 4 < length
                    && isHexDigit(value.charAt(i + 1)) && isHexDigit(value.charAt(i + 2))
                    && isHexDigit(value.charAt(i + 3)) && isHexDigit(value.charAt(i + 4))) {
                i += 4;
                continue;
            }
            return false;
        }
        return true;
    }

    private static boolean isHexDigit(char c) {
        return (c >= '0' && c <= '9') || (c >= 'a' && c <= 'f') || (c >= 'A' && c <= 'F');
    }

    private static Object requireScalar(String parameterName, Object value) {
        if (value instanceof Number || value instanceof Boolean) {
            return value;
        }
        throw new IllegalArgumentException(f("Unsupported value type %s for parameter <%s>",
                value.getClass().getSimpleName(), parameterName));
    }

    static final String generateForFunction(RuleBuilderStep step, FunctionDescriptor<?> function) {
        return generateForFunction(step, function, 1);
    }

    static final String generateForFunction(RuleBuilderStep step, FunctionDescriptor<?> function, int level) {
        String syntax = function.name() + "(";
        String params = function.params().stream()
                .map(p -> addFunctionParameter(p, step))
                .filter(Objects::nonNull)
                .collect(Collectors.joining("," + ConditionParser.NL));
        if (StringUtils.isEmpty(params)) {
            return syntax + ")";
        } else {
            return syntax + ConditionParser.NL + params + ConditionParser.NL + StringUtils.repeat("  ", level) + ")";
        }
    }

    static final String addFunctionParameter(ParameterDescriptor descriptor, RuleBuilderStep step) {
        final String parameterName = descriptor.name(); // parameter name needed by function
        final Map<String, Object> parameters = step.parameters();
        if (Objects.isNull(parameters)) {
            return null;
        }
        final Object value = parameters.get(parameterName); // parameter value set by rule definition
        String syntax = "    " + parameterName + " : ";
        if (value == null) {
            return null;
        } else if (value instanceof String valueString) {
            if (StringUtils.isEmpty(valueString)) {
                return null;
            } else if (valueString.startsWith("$")) { // value set as variable
                syntax += requireIdentifier(valueString.substring(1), "variable reference for parameter " + parameterName);
            } else {
                syntax += "\"" + StringEscapeUtils.escapeJava(valueString) + "\""; // value set as string
            }
        } else {
            syntax += requireScalar(parameterName, value);
        }
        return syntax;
    }

    static final String generateForFragment(RuleBuilderStep step, Configuration configuration) {
        final String fragmentName = step.function();
        final Map<String, Object> filteredParams = new HashMap<>();
        if (step.parameters() != null) {
            for (Map.Entry<String, Object> val : step.parameters().entrySet()) {
                if (val.getValue() == null) {
                    continue;
                }
                if (val.getValue() instanceof String s) {
                    if (StringUtils.isBlank(s)) {
                    } else if (s.startsWith("$")) {
                        filteredParams.put(val.getKey(), requireIdentifier(s.substring(1), "variable reference for parameter " + val.getKey()));
                    } else if (isValidStringLiteralContent(s)) {
                        filteredParams.put(val.getKey(), "\"" + s + "\"");
                    } else {
                        throw new IllegalArgumentException(f("Invalid value for parameter <%s>: unescaped double quote or invalid escape sequence", val.getKey()));
                    }
                } else {
                    filteredParams.put(val.getKey(), requireScalar(val.getKey(), val.getValue()));
                }
            }
        }
        try {
            Template template = configuration.getTemplate(fragmentName);
            StringWriter writer = new StringWriter();
            template.process(filteredParams, writer);
            writer.close();
            return writer.toString();
        } catch (TemplateNotFoundException e) {
            throw new IllegalArgumentException(f("No template found for fragment %s", fragmentName));
        } catch (Exception e) {
            throw new IllegalArgumentException("Error converting fragment template to fragment.", e);
        }

    }

}
