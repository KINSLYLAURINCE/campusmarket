#include "list_parser.h"

#include <string.h>

static const char *const allowed_tokens[LIST_ALLOWED_COUNT] = {
    "alpha",
    "beta",
    "gamma",
    "delta"
};

static int token_allowed(const char *token, size_t token_len)
{
    size_t i;

    for (i = 0u; i < LIST_ALLOWED_COUNT; ++i) {
        const char *candidate = allowed_tokens[i];
        size_t candidate_len = strlen(candidate);

        if (candidate_len == token_len && memcmp(token, candidate, token_len) == 0) {
            return 1;
        }
    }

    return 0;
}

static int token_char_valid(unsigned char c)
{
    return (c >= (unsigned char)'a' && c <= (unsigned char)'z') ||
           (c >= (unsigned char)'0' && c <= (unsigned char)'9');
}

ListStatus list_parse(const char *input, size_t input_len, TokenList *out)
{
    size_t i;
    size_t token_start = 0u;

    if (out == NULL) {
        return LIST_STATUS_INVALID;
    }

    out->count = 0u;

    if (input == NULL || input_len == 0u) {
        return LIST_STATUS_INVALID;
    }

    if (input_len > LIST_MAX_INPUT_LEN) {
        return LIST_STATUS_TOO_LONG;
    }

    for (i = 0u; i <= input_len; ++i) {
        if (i == input_len || input[i] == ',') {
            size_t token_len = i - token_start;

            if (token_len == 0u || token_len > LIST_MAX_TOKEN_LEN) {
                return LIST_STATUS_INVALID;
            }

            if (!token_allowed(input + token_start, token_len)) {
                return LIST_STATUS_DISALLOWED_TOKEN;
            }

            if (out->count >= LIST_MAX_TOKENS) {
                return LIST_STATUS_TOO_MANY_TOKENS;
            }

            memcpy(out->tokens[out->count], input + token_start, token_len);
            out->tokens[out->count][token_len] = '\0';
            ++out->count;
            token_start = i + 1u;

            if (i == input_len) {
                break;
            }
        } else if (!token_char_valid((unsigned char)input[i])) {
            return LIST_STATUS_INVALID;
        }
    }

    return LIST_STATUS_OK;
}
