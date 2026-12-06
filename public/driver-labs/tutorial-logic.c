#include <config.h>
#include <stdint.h>
#include <libsigrok/libsigrok.h>
#include "libsigrok-internal.h"

struct dev_context {
    uint64_t samplerate;
    uint64_t limit;
    uint64_t sent;
    gboolean running;
};

static const uint64_t rates[] = { SR_KHZ(100), SR_MHZ(1) };
static const uint32_t drvopts[] = { SR_CONF_LOGIC_ANALYZER };
static const uint32_t devopts[] = {
    SR_CONF_SAMPLERATE | SR_CONF_GET | SR_CONF_SET | SR_CONF_LIST,
    SR_CONF_LIMIT_SAMPLES | SR_CONF_GET | SR_CONF_SET,
};

static GSList *scan(struct sr_dev_driver *di, GSList *options)
{
    struct sr_dev_inst *sdi;
    struct dev_context *devc;
    int i;
    char name[16];

    (void)options;
    sdi = g_malloc0(sizeof(*sdi));
    devc = g_malloc0(sizeof(*devc));
    sdi->status = SR_ST_INACTIVE;
    sdi->vendor = g_strdup("Tutorial");
    sdi->model = g_strdup("Logic 8");
    sdi->priv = devc;
    devc->samplerate = rates[0];
    devc->limit = 4096;

    for (i = 0; i < 8; i++) {
        g_snprintf(name, sizeof(name), "D%d", i);
        sr_channel_new(sdi, i, SR_CHANNEL_LOGIC, TRUE, name);
    }
    return std_scan_complete(di, g_slist_append(NULL, sdi));
}

static int config_get(uint32_t key, GVariant **data,
    const struct sr_dev_inst *sdi, const struct sr_channel_group *cg)
{
    struct dev_context *d;
    if (!sdi || cg)
        return SR_ERR_ARG;
    d = sdi->priv;
    switch (key) {
    case SR_CONF_SAMPLERATE:
        *data = g_variant_new_uint64(d->samplerate);
        return SR_OK;
    case SR_CONF_LIMIT_SAMPLES:
        *data = g_variant_new_uint64(d->limit);
        return SR_OK;
    default:
        return SR_ERR_NA;
    }
}

static int config_set(uint32_t key, GVariant *data,
    const struct sr_dev_inst *sdi, const struct sr_channel_group *cg)
{
    struct dev_context *d;
    uint64_t v;
    if (!sdi || cg)
        return SR_ERR_ARG;
    d = sdi->priv;
    if (d->running)
        return SR_ERR;
    switch (key) {
    case SR_CONF_SAMPLERATE:
        v = g_variant_get_uint64(data);
        if (v != rates[0] && v != rates[1])
            return SR_ERR_ARG;
        d->samplerate = v;
        return SR_OK;
    case SR_CONF_LIMIT_SAMPLES:
        v = g_variant_get_uint64(data);
        if (!v)
            return SR_ERR_ARG;
        d->limit = v;
        return SR_OK;
    default:
        return SR_ERR_NA;
    }
}

static int config_list(uint32_t key, GVariant **data,
    const struct sr_dev_inst *sdi, const struct sr_channel_group *cg)
{
    if (cg)
        return SR_ERR_NA;
    switch (key) {
    case SR_CONF_SCAN_OPTIONS:
    case SR_CONF_DEVICE_OPTIONS:
        return STD_CONFIG_LIST(key, data, sdi, cg,
            NO_OPTS, drvopts, devopts);
    case SR_CONF_SAMPLERATE:
        *data = std_gvar_samplerates(ARRAY_AND_SIZE(rates));
        return SR_OK;
    default:
        return SR_ERR_NA;
    }
}

static int stop(struct sr_dev_inst *sdi);

static int tick(int fd, int revents, void *cb_data)
{
    struct sr_dev_inst *sdi = cb_data;
    struct dev_context *d = sdi->priv;
    uint8_t buf[1024];
    size_t n, i;
    struct sr_datafeed_logic logic;
    struct sr_datafeed_packet packet;

    (void)fd;
    (void)revents;
    if (!d->running)
        return G_SOURCE_REMOVE;
    n = (size_t)MIN((uint64_t)sizeof(buf), d->limit - d->sent);
    for (i = 0; i < n; i++)
        buf[i] = (uint8_t)(d->sent + i);

    logic = (struct sr_datafeed_logic){
        .length = n, .unitsize = 1,
        .format = LA_SPLIT_DATA, .data = buf
    };
    packet = (struct sr_datafeed_packet){
        .type = SR_DF_LOGIC, .payload = &logic
    };
    if (sr_session_send(sdi, &packet) != SR_OK) {
        sr_dev_acquisition_stop(sdi);
        return G_SOURCE_REMOVE;
    }
    d->sent += n;
    if (d->sent == d->limit) {
        sr_dev_acquisition_stop(sdi);
        return G_SOURCE_REMOVE;
    }
    return G_SOURCE_CONTINUE;
}

static int start(const struct sr_dev_inst *sdi)
{
    struct dev_context *d = sdi->priv;
    GSList *l;
    int ret;

    if (d->running)
        return SR_ERR;
    for (l = sdi->channels; l; l = l->next) {
        struct sr_channel *ch = l->data;
        if (!ch->enabled)
            return SR_ERR_ARG;
    }
    d->sent = 0;
    d->running = TRUE;
    ret = sr_session_source_add(sdi->session, -1, 0, 25,
        tick, (void *)sdi);
    if (ret != SR_OK) {
        d->running = FALSE;
        return ret;
    }
    ret = std_session_send_df_header(sdi);
    if (ret != SR_OK) {
        sr_session_source_remove(sdi->session, -1);
        d->running = FALSE;
    }
    return ret;
}

static int stop(struct sr_dev_inst *sdi)
{
    struct dev_context *d = sdi->priv;
    if (!d->running)
        return SR_OK;
    d->running = FALSE;
    sr_session_source_remove(sdi->session, -1);
    return std_session_send_df_end(sdi);
}

static struct sr_dev_driver tutorial_driver = {
    .name = "tutorial-logic",
    .longname = "Tutorial Logic Analyzer",
    .api_version = 1,
    .init = std_init,
    .cleanup = std_cleanup,
    .scan = scan,
    .dev_list = std_dev_list,
    .dev_clear = std_dev_clear,
    .config_get = config_get,
    .config_set = config_set,
    .config_list = config_list,
    .dev_open = std_dummy_dev_open,
    .dev_close = std_dummy_dev_close,
    .dev_acquisition_start = start,
    .dev_acquisition_stop = stop,
    .context = NULL,
};
SR_REGISTER_DEV_DRIVER(tutorial_driver);
