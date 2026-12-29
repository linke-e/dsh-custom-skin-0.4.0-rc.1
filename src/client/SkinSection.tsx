/** Wallpaper library and skin controls rendered in DSH settings. */

import { useRef, useState, useSyncExternalStore, type ChangeEvent, type DragEvent } from 'react'
import type { SkinSectionProps } from './contracts.ts'
import type { ImageFit, ImagePosition } from './skin-controller.ts'

/** One confirmation awaiting the native dialog's answer. */
type PendingConfirmation = { kind: 'remove'; id: string } | { kind: 'clear' } | null

/** Render the complete wallpaper settings page. */
export function SkinSection({ t, useSkin, controller, locale }: SkinSectionProps) {
  const state = useSkin(snapshot => snapshot)
  const localeState = useSyncExternalStore(
    listener => locale.subscribe(listener),
    () => locale.getSnapshot(),
    () => locale.getSnapshot(),
  )
  const [dragging, setDragging] = useState(false)
  const [pending, setPending] = useState<PendingConfirmation>(null)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const dragDepth = useRef(0)

  const add = (files: FileList | null): void => {
    if (files === null || !state.ready) return
    void controller.addFiles([...files])
  }
  const onInput = (event: ChangeEvent<HTMLInputElement>): void => {
    add(event.target.files)
    event.target.value = ''
  }
  const onDragEnter = (event: DragEvent<HTMLLabelElement>): void => {
    event.preventDefault()
    dragDepth.current += 1
    setDragging(true)
  }
  const onDragLeave = (): void => {
    dragDepth.current = Math.max(0, dragDepth.current - 1)
    if (dragDepth.current === 0) setDragging(false)
  }
  const onDrop = (event: DragEvent<HTMLLabelElement>): void => {
    event.preventDefault()
    dragDepth.current = 0
    setDragging(false)
    add(event.dataTransfer.files)
  }

  const confirm = (action: PendingConfirmation): void => {
    const dialog = dialogRef.current
    if (dialog === null || dialog.open) return
    setPending(action)
    dialog.showModal()
  }
  const onDialogClose = (): void => {
    const dialog = dialogRef.current
    const confirmed = dialog?.returnValue === 'confirm'
    if (dialog !== null) dialog.returnValue = ''
    const action = pending
    setPending(null)
    if (!confirmed || action === null) return
    if (action.kind === 'remove') void controller.remove(action.id)
    else void controller.clear()
  }

  return (
    <section className="dsh-skin-section" aria-busy={!state.ready}>
      <div>
        <h2>{t('title')}</h2>
        <p className="dsh-skin-intro">{t('intro')}</p>
      </div>

      <div className="dsh-skin-language">
        <span className="dsh-skin-toggle-copy">
          <span>{t('language')}</span>
          <small className="dsh-skin-hint">{t('languageHint')}</small>
        </span>
        <select
          aria-label={t('language')}
          value={localeState.active}
          onChange={(event) => { locale.setLocale(event.target.value) }}
        >
          {localeState.locales.map(option => (
            <option key={option.id} value={option.id}>{option.label}</option>
          ))}
        </select>
      </div>

      <label
        className="dsh-skin-drop"
        data-dragging={dragging || undefined}
        onDragEnter={onDragEnter}
        onDragLeave={onDragLeave}
        onDragOver={(event) => { event.preventDefault() }}
        onDrop={onDrop}
      >
        <strong>{t('upload')}</strong>
        <span className="dsh-skin-hint">{t('uploadHint')}</span>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
          aria-label={t('upload')}
          disabled={!state.ready}
          multiple
          onChange={onInput}
        />
      </label>

      {state.error !== undefined && (
        <p className="dsh-skin-error" role="alert">
          {t(state.error === 'storage'
            ? 'storageError'
            : state.error === 'invalid-file'
              ? 'invalidFile'
              : state.error === 'mutation'
                ? 'mutationError'
                : 'uploadError')}
        </p>
      )}

      {!state.ready
        ? <p className="dsh-skin-hint">{t('loading')}</p>
        : state.wallpapers.length === 0
          ? <p className="dsh-skin-hint">{t('empty')}</p>
          : (
            <div className="dsh-skin-grid">
              {state.wallpapers.map(item => {
                const active = item.id === state.activeId
                return (
                  <article className="dsh-skin-card" data-active={active || undefined} key={item.id}>
                    <img
                      className="dsh-skin-thumb"
                      src={item.url}
                      alt={item.name}
                      decoding="async"
                      loading={active ? 'eager' : 'lazy'}
                    />
                    {active && <span className="dsh-skin-badge">{t('active')}</span>}
                    <div className="dsh-skin-card-body">
                      <span className="dsh-skin-name" title={item.name}>{item.name}</span>
                      {!active && <button className="dsh-skin-button" type="button" onClick={() => { controller.select(item.id) }}>{t('use')}</button>}
                      <button className="dsh-skin-button dsh-skin-button-danger" type="button" onClick={() => { confirm({ kind: 'remove', id: item.id }) }}>{t('remove')}</button>
                    </div>
                  </article>
                )
              })}
            </div>
          )}

      <label className="dsh-skin-toggle">
        <input type="checkbox" checked={state.enabled} onChange={(event) => { controller.setEnabled(event.target.checked) }} />
        <span className="dsh-skin-toggle-copy">
          <span>{t('enabled')}</span>
          <small className="dsh-skin-hint">{t('enabledHint')}</small>
        </span>
      </label>

      <div className="dsh-skin-controls">
        <label className="dsh-skin-control">
          <span className="dsh-skin-control-head"><span>{t('fit')}</span></span>
          <select value={state.fit} onChange={(event) => { controller.setFit(event.target.value as ImageFit) }}>
            <option value="cover">{t('cover')}</option>
            <option value="contain">{t('contain')}</option>
            <option value="fill">{t('stretch')}</option>
          </select>
        </label>
        <label className="dsh-skin-control">
          <span className="dsh-skin-control-head"><span>{t('position')}</span></span>
          <select value={state.position} onChange={(event) => { controller.setPosition(event.target.value as ImagePosition) }}>
            <option value="center">{t('center')}</option>
            <option value="top">{t('top')}</option>
            <option value="bottom">{t('bottom')}</option>
          </select>
        </label>
        <label className="dsh-skin-control">
          <span className="dsh-skin-control-head"><span>{t('dim')}</span><output>{state.dim}%</output></span>
          <input type="range" min="0" max="75" value={state.dim} onChange={(event) => { controller.setDim(event.target.valueAsNumber) }} />
        </label>
        <label className="dsh-skin-control">
          <span className="dsh-skin-control-head"><span>{t('blur')}</span><output>{state.blur}px</output></span>
          <input type="range" min="0" max="24" value={state.blur} onChange={(event) => { controller.setBlur(event.target.valueAsNumber) }} />
        </label>
        <label className="dsh-skin-control">
          <span className="dsh-skin-control-head"><span>{t('surface')}</span><output>{state.surface}%</output></span>
          <input type="range" min="10" max="96" value={state.surface} onChange={(event) => { controller.setSurface(event.target.valueAsNumber) }} />
        </label>
      </div>

      <div className="dsh-skin-actions">
        <button className="dsh-skin-button" type="button" onClick={() => { controller.reset() }}>{t('reset')}</button>
        {state.wallpapers.length > 0 && (
          <button className="dsh-skin-button dsh-skin-button-danger" type="button" onClick={() => { confirm({ kind: 'clear' }) }}>{t('clear')}</button>
        )}
      </div>

      <dialog ref={dialogRef} className="dsh-skin-confirm" onClose={onDialogClose} aria-labelledby="dsh-skin-confirm-title">
        <h3 id="dsh-skin-confirm-title">
          {pending?.kind === 'clear' ? t('clearConfirm') : pending?.kind === 'remove' ? t('removeConfirm') : ''}
        </h3>
        <form method="dialog">
          <button className="dsh-skin-button" value="cancel" autoFocus>{t('cancel')}</button>
          <button className="dsh-skin-button dsh-skin-button-danger" value="confirm">
            {pending?.kind === 'clear' ? t('clear') : t('remove')}
          </button>
        </form>
      </dialog>
    </section>
  )
}
