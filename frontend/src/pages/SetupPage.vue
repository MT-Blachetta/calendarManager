<script setup lang="ts">
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import SelectButton from 'primevue/selectbutton'
import BackendForm from '@/components/settings/BackendForm.vue'
import { useUiStore } from '@/stores/ui'
import { LOCALES, LOCALE_NAMES } from '@/i18n'
import { afterSetupTarget } from '@/lib/routes'

/** Start page, shown while no backend address is stored in this browser. */
const ui = useUiStore()
const route = useRoute()
const router = useRouter()
const { t } = useI18n()

const languageOptions = LOCALES.map((value) => ({ value, label: LOCALE_NAMES[value] }))

function connected() {
  router.replace(afterSetupTarget(route.query.redirect))
}
</script>

<template>
  <div class="setup">
    <SelectButton
      v-model="ui.locale"
      class="language"
      :options="languageOptions"
      option-label="label"
      option-value="value"
      :allow-empty="false"
      size="small"
      :aria-label="t('settings.language')"
    >
      <template #option="{ option }">
        <span :lang="option.value">{{ option.label }}</span>
      </template>
    </SelectButton>

    <main class="card panel" aria-labelledby="setup-title">
      <div class="brand">
        <img src="/favicon.svg" alt="" width="36" height="36" />
        <div>
          <div class="brand-name">calendarManager</div>
          <div class="muted brand-sub">{{ t('app.tagline') }}</div>
        </div>
      </div>

      <div class="intro">
        <h1 id="setup-title"><i class="pi pi-server" />{{ t('setup.title') }}</h1>
        <p class="muted">{{ t('setup.intro') }}</p>
      </div>

      <BackendForm
        :initial="null"
        :submit-label="t('setup.connect')"
        submit-icon="pi pi-sign-in"
        id-prefix="setup"
        @saved="connected"
      />

      <p class="muted note"><i class="pi pi-info-circle" /> {{ t('setup.storageNote') }}</p>
    </main>
  </div>
</template>

<style scoped>
.setup {
  position: relative;
  display: grid;
  place-items: center;
  min-height: 100%;
  padding: 56px 16px 32px;
  overflow: auto;
}

.language {
  position: absolute;
  top: 16px;
  right: 16px;
}

.panel {
  display: flex;
  flex-direction: column;
  gap: 22px;
  width: min(100%, 520px);
  padding: 28px 32px;
}

.brand {
  display: flex;
  align-items: center;
  gap: 12px;
}

.brand-name {
  font-size: 16px;
  font-weight: 700;
  letter-spacing: -0.01em;
}

.brand-sub {
  font-size: 12px;
}

.intro h1 {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 19px;
}

.intro h1 i {
  font-size: 17px;
  color: var(--app-accent);
}

.intro p {
  margin: 8px 0 0;
}

.note {
  margin: 0;
  padding-top: 14px;
  border-top: 1px solid var(--app-border-subtle);
  font-size: 12.5px;
}

@media (max-width: 480px) {
  .panel {
    padding: 20px;
  }
}
</style>
