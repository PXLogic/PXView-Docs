#include "libsigrokdecode.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

typedef struct {
    int out_ann;
    int have_first;
    uint8_t first;
    uint64_t ss;
} word_state;

static const char *inputs[] = {"stack_byte", NULL};
static const char *tags[] = {"Util", NULL};
static const char *labels[][3] = {{"", "word", "Word"}};
static const int classes[] = {0};
static const struct srd_c_ann_row rows[] = {
    {"words", "Words", classes, 1},
};

static void reset(struct srd_decoder_inst *di)
{
    word_state *s = c_decoder_get_private(di);
    if (!s) {
        s = calloc(1, sizeof(*s));
        if (!s) return;
        c_decoder_set_private(di, s);
    }
    s->have_first = 0;
    s->first = 0;
    s->ss = 0;
    s->out_ann = -1;
}

static void start(struct srd_decoder_inst *di)
{
    word_state *s = c_decoder_get_private(di);
    if (s) s->out_ann = c_reg_out(di, SRD_OUTPUT_ANN, "stack_word");
}

static void decode_upper(struct srd_decoder_inst *di,
                         uint64_t ss, uint64_t es, const char *cmd,
                         const c_field *fields, int n_fields)
{
    word_state *s = c_decoder_get_private(di);
    if (!s || s->out_ann < 0 || !cmd || strcmp(cmd, "BYTE") != 0)
        return;
    if (!fields || n_fields != 1 || fields[0].type != C_FIELD_U8)
        return;

    uint8_t value = fields[0].u8;
    if (!s->have_first) {
        s->first = value;
        s->ss = ss;
        s->have_first = 1;
        return;
    }
    unsigned word = ((unsigned)s->first << 8) | value;
    char text[32];
    snprintf(text, sizeof(text), "Word: 0x%04X", word);
    c_put(di, s->ss, es, s->out_ann, 0, text);
    s->have_first = 0;
}

static void destroy(struct srd_decoder_inst *di)
{
    free(c_decoder_get_private(di));
    c_decoder_set_private(di, NULL);
}

C_DECODER_DEFINE(stack_word,
    .id = "stack_word_c", .name = "Stack word (C)",
    .longname = "Stack word consumer (C)", .desc = "Combine byte events.",
    .license = "gplv2+",
    .inputs = inputs, .num_inputs = 1,
    .tags = tags, .num_tags = 1,
    .ann_labels = labels, .num_annotations = 1,
    .annotation_rows = rows, .num_annotation_rows = 1,
    .state_size = sizeof(word_state),
    .reset = reset, .start = start,
    .decode_upper = decode_upper, .destroy = destroy
)
