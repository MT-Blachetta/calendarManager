<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import { checkBackend, saveBackend, type BackendCheck } from '@/api/backend'
import {
  DEFAULT_BACKEND,
  parseBackendInput,
  toBaseUrl,
  type BackendAddress,
  type BackendInputError,
} from '@/lib/backend'

/**
 * Host and port of the REST API, with a connection test. Used on the start page and in the settings.
 * Saving checks the connection first; if the backend does not answer, it can still be saved ("Save anyway"),
 * e.g. when it is started later.
 */
const props = defineProps<{
  /** Prefills the fields; `null` leaves them empty (the placeholders show the defaults). */
  initial: BackendAddress | null
  submitLabel: string
  submitIcon?: string
  /** Prefix for the input ids (unique per page). */
  idPrefix: string
}>()
const emit = defineEmits<{ saved: [address: BackendAddress] }>()
const { t } = useI18n()

/** The host field keeps `https://` so that a saved HTTPS address round-trips. */
const host = ref(props.initial ? (props.initial.protocol === 'https' ? 'https://' : '') + props.initial.host : '')
const port = ref(props.initial ? String(props.initial.port) : '')

const inputError = ref<BackendInputError | null>(null)
const check = ref<{ result: BackendCheck; address: BackendAddress } | null>(null)
const busy = ref(false)
/** Increments on every edit, so a check that finishes after the fields changed is discarded. */
let revision = 0

watch([host, port], () => {
  revision++
  inputError.value = null
  check.value = null
})

const ids = computed(() => ({
  host: `${props.idPrefix}-host`,
  hostHelp: `${props.idPrefix}-host-help`,
  port: `${props.idPrefix}-port`,
  status: `${props.idPrefix}-status`,
}))

const statusText = computed(() => {
  if (inputError.value) return t(`backend.${inputError.value}`)
  if (!check.value) return ''
  const url = toBaseUrl(check.value.address)
  return t(`backend.${check.value.result}`, { url, origin: window.location.origin })
})

async function test(): Promise<BackendCheck | null> {
  const parsed = parseBackendInput(host.value, port.value)
  if (!parsed.ok) {
    inputError.value = parsed.error
    return null
  }
  const started = revision
  busy.value = true
  try {
    const result = await checkBackend(parsed.address)
    if (started !== revision) return null
    check.value = { result, address: parsed.address }
    return result
  } finally {
    busy.value = false
  }
}

async function submit() {
  if (busy.value) return
  if ((await test()) === 'ok') save(check.value!.address)
}

function save(address: BackendAddress) {
  saveBackend(address)
  emit('saved', address)
}
</script>

<template>
  <form class="backend-form" novalidate @submit.prevent="submit">
    <div class="fields">
      <div class="field">
        <label :for="ids.host">{{ t('backend.host') }}</label>
        <InputText
          :id="ids.host"
          v-model="host"
          :placeholder="DEFAULT_BACKEND.host"
          autocomplete="off"
          autocapitalize="off"
          spellcheck="false"
          :invalid="inputError === 'invalidHost'"
          :aria-describedby="`${ids.hostHelp} ${ids.status}`"
        />
        <small :id="ids.hostHelp" class="hint">{{ t('backend.hostHelp') }}</small>
      </div>
      <div class="field port">
        <label :for="ids.port">{{ t('backend.port') }}</label>
        <InputText
          :id="ids.port"
          v-model="port"
          :placeholder="String(DEFAULT_BACKEND.port)"
          inputmode="numeric"
          maxlength="5"
          autocomplete="off"
          :invalid="inputError === 'invalidPort'"
          :aria-describedby="ids.status"
        />
      </div>
    </div>

    <div :id="ids.status" class="status" aria-live="polite">
      <Message
        v-if="statusText"
        :severity="inputError ? 'error' : check?.result === 'ok' ? 'success' : 'warn'"
        size="small"
        :icon="inputError ? 'pi pi-times-circle' : check?.result === 'ok' ? 'pi pi-check-circle' : 'pi pi-exclamation-triangle'"
      >
        {{ statusText }}
      </Message>
    </div>

    <div class="actions">
      <Button type="submit" :label="submitLabel" :icon="submitIcon" :loading="busy" />
      <Button
        type="button"
        :label="t('backend.test')"
        icon="pi pi-wifi"
        severity="secondary"
        outlined
        :disabled="busy"
        @click="test"
      />
      <Button
        v-if="check && check.result !== 'ok'"
        type="button"
        :label="t('backend.saveAnyway')"
        severity="secondary"
        text
        @click="save(check.address)"
      />
    </div>
  </form>
</template>

<style scoped>
.backend-form {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.fields {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 110px;
  gap: 12px;
  align-items: start;
}

.status:empty {
  display: none;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

@media (max-width: 480px) {
  .fields {
    grid-template-columns: 1fr;
  }

  .port {
    max-width: 140px;
  }
}
</style>
