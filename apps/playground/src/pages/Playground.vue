<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue';
import { useQuasar } from 'quasar';
import { Md3eBtn } from '@inscriva/quasar-repaint-md3e/components/Md3eBtn';
import { Md3eBtnGroup } from '@inscriva/quasar-repaint-md3e/components/Md3eBtnGroup';
import { Md3eFab } from '@inscriva/quasar-repaint-md3e/components/Md3eFab';
import { Md3eFabAction } from '@inscriva/quasar-repaint-md3e/components/Md3eFabAction';
import { Md3eToolbar } from '@inscriva/quasar-repaint-md3e/components/Md3eToolbar';
import { Md3eSlider } from '@inscriva/quasar-repaint-md3e/components/Md3eSlider';
import { applyPalette, createPaletteScope, generatePaletteFromHex, resetPalette } from '@inscriva/quasar-repaint-md3e/palette';

const $q = useQuasar();
const date = ref('2026/12/13');
const time = ref('14:30');
const color = ref('#6750a4');
const selected = ref('First');
const slider = ref(40);
const toggled = ref(false);
const options = ['First', 'Second', 'Third', 'Fourth', 'Fifth'];
const scopedPalette = ref<HTMLElement>();
let paletteScope: ReturnType<typeof createPaletteScope> | undefined;
onBeforeUnmount(() => paletteScope?.remove());

function prompt() {
  $q.dialog({ title: 'Prompt', message: 'Enter a value', prompt: { model: 'Populated label', label: 'Floating label', outlined: true } });
}
function optionDialog() {
  $q.dialog({ title: 'Options', message: 'Choose an option', options: { type: 'radio', model: 'one', items: [{ label: 'One', value: 'one' }, { label: 'Two', value: 'two' }] } });
}
function notify(type?: 'positive' | 'negative' | 'warning' | 'info', custom = false) {
  $q.notify({ message: type ?? (custom ? 'Custom notification' : 'Plain notification'), type, timeout: 0, group: false, ...(custom ? { color: 'purple', textColor: 'yellow' } : {}), actions: [{ label: 'Dismiss' }] });
}
function applyScoped() {
  if (!scopedPalette.value) return;
  paletteScope?.remove();
  paletteScope = createPaletteScope();
  paletteScope.applyPalette(generatePaletteFromHex('#008577'));
  paletteScope.attach(scopedPalette.value);
}
</script>

<template>
  <q-layout view="hHh lpR fFf">
    <q-header>
      <Md3eToolbar><q-toolbar-title>Quasar Repaint playground</q-toolbar-title><q-btn data-testid="dark-toggle" label="Toggle dark" @click="$q.dark.toggle()" /></Md3eToolbar>
    </q-header>
    <q-page-container><q-page class="playground override-sentinel">
      <p>Fresh Paint and MD3E were created by <a href="https://github.com/anoyomoose">Anoyomoose</a>.</p>
      <section aria-labelledby="palette-title">
        <h1 id="palette-title" class="text-h4">Material Design 3 Expressive</h1>
        <div class="controls">
          <q-btn data-testid="palette-apply" label="Apply teal palette" @click="applyPalette(generatePaletteFromHex('#008577'))" />
          <q-btn data-testid="palette-reset" label="Reset palette" @click="resetPalette" />
          <q-btn data-testid="palette-scope" label="Apply scoped palette" @click="applyScoped" />
        </div>
        <div ref="scopedPalette" data-testid="scoped-palette"><Md3eBtn primary label="Scoped sample" /></div>
      </section>
      <section aria-labelledby="picker-title">
        <h2 id="picker-title" class="text-h5">Pickers</h2>
        <div class="examples">
          <q-date v-model="date" data-testid="date-inline" />
          <div class="controls">
            <q-btn data-testid="date-popup" label="Date popup"><q-popup-proxy :breakpoint="0"><q-date v-model="date" data-testid="date-popup-picker" /></q-popup-proxy></q-btn>
            <q-btn data-testid="time-popup" label="Time popup"><q-popup-proxy :breakpoint="0"><q-time v-model="time" data-testid="time-popup-picker" /></q-popup-proxy></q-btn>
            <q-btn data-testid="color-popup" label="Color popup"><q-popup-proxy :breakpoint="0"><q-color v-model="color" data-testid="color-popup-picker" /></q-popup-proxy></q-btn>
          </div>
        </div>
      </section>
      <section aria-labelledby="dialog-title">
        <h2 id="dialog-title" class="text-h5">Dialogs and notifications</h2>
        <div class="controls">
          <q-btn data-testid="prompt" label="Open prompt" @click="prompt" />
          <q-btn data-testid="options-dialog" label="Open options" @click="optionDialog" />
          <q-btn data-testid="notify-plain" label="Plain notification" @click="notify()" />
          <q-btn v-for="type in (['positive', 'negative', 'warning', 'info'] as const)" :key="type" :data-testid="`notify-${type}`" :label="type" @click="notify(type)" />
          <q-btn data-testid="notify-custom" label="Custom notification" @click="notify(undefined, true)" />
        </div>
      </section>
      <section aria-labelledby="list-title">
        <h2 id="list-title" class="text-h5">Lists and menus</h2>
        <div class="examples">
          <q-list dark class="sample" data-testid="dark-list">
            <q-item dark active><q-item-section>Active item</q-item-section><q-item-section side data-testid="dark-active-side">Active side</q-item-section></q-item>
            <q-item dark to="/"><q-item-section>Active route</q-item-section><q-item-section side data-testid="dark-route-side">Route side</q-item-section></q-item>
            <q-item dark><q-item-section>Inactive item</q-item-section><q-item-section side data-testid="dark-inactive-side">Inactive side</q-item-section></q-item>
          </q-list>
          <q-select v-model="selected" :options="options" outlined color="primary" label="Selected option" data-testid="select" />
          <q-btn v-for="variant in ['normal', 'vibrant']" :key="variant" :label="`${variant} menu`" :data-testid="`menu-${variant}`">
            <q-menu :class="variant === 'vibrant' ? 'q-menu--vibrant' : ''" :data-testid="`popup-${variant}`" max-height="180px">
              <q-list style="max-height: 160px; overflow: auto">
                <q-item v-for="index in 8" :key="index" dark :active="index === 1" :class="index === 1 ? 'text-primary' : ''" :data-testid="`${variant}-item-${index}`" clickable>
                  <q-item-section><q-item-label>Menu option {{ index }}</q-item-label><q-item-label caption>Supporting second line</q-item-label></q-item-section>
                  <q-item-section side>Side</q-item-section>
                </q-item>
              </q-list>
            </q-menu>
          </q-btn>
        </div>
      </section>
      <section aria-labelledby="wrapper-title">
        <h2 id="wrapper-title" class="text-h5">Expressive components</h2>
        <div class="examples">
          <Md3eBtnGroup connected><Md3eBtn v-model="toggled" data-testid="wrapper-toggle" label="Toggle sample" /><Md3eBtn label="Second button" /></Md3eBtnGroup>
          <Md3eSlider v-model="slider" data-testid="wrapper-slider" size="sm" aria-label="Expressive slider" style="width: 240px" />
          <Md3eFab data-testid="wrapper-fab" icon="add" label="Actions"><Md3eFabAction icon="edit" label="Edit" /><Md3eFabAction icon="share" label="Share" /></Md3eFab>
        </div>
      </section>
    </q-page></q-page-container>
  </q-layout>
</template>
