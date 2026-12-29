/** Typed contracts tying the plugin to the published DSH 0.4 client surface. */

import type { Context as ClientContext } from '@deepseek-ai/cordis'
// Type-only merges and service types: ctx.slots (ui-renderer), ctx.locale
// (locale), the 'settings.section' SlotMap entry (ui-settings), and the
// slot/locale vocabulary (ui-slots). All erased at build time, so the shipped
// client bundle stays free of runtime DSH imports.
import type {} from '@deepseek-ai/dsh-client-ui-renderer/client'
import type {} from '@deepseek-ai/dsh-client-locale/client'
import type { SettingsSectionOwnerProps } from '@deepseek-ai/dsh-client-ui-settings/client'
import type { PropsSlotHooks, TranslateNS } from '@deepseek-ai/dsh-client-ui-slots/client'
import type { SkinController } from './skin-controller.ts'

/** Dictionary namespace owned by this plugin. */
export const NS = 'dsh.custom-skin'

/** Dictionary keys of the plugin namespace (drives the LocaleNamespaceMap merge below). */
export type SkinLocaleKey = keyof typeof import('./locales.ts').en

declare module '@deepseek-ai/dsh-client-ui-slots/client' {
  interface LocaleNamespaceMap {
    /** Wallpaper and skin settings copy. */
    'dsh.custom-skin': SkinLocaleKey
  }
}

/** Injected business face of the wallpaper section entry. */
export interface SkinSectionInjected {
  controller: SkinController
  locale: LocaleController
  /** Framework synthesizes the `useSkin` selector hook from this compartment. */
  hooks: { skin: SkinController }
  t: TranslateNS<'dsh.custom-skin'>
}

/** Complete props composed for the section: shell owner share + injected face + hook seats. */
export type SkinSectionProps = SettingsSectionOwnerProps & Omit<SkinSectionInjected, 'hooks'>
  & PropsSlotHooks<SkinSectionInjected['hooks']>

/** Locale service face the language switcher consumes (the DSH LocaleRuntime). */
export type LocaleController = import('@deepseek-ai/dsh-client-locale/client').LocaleRuntime

export type { ClientContext }
