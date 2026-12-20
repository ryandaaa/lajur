<script setup>
import Editor from './Editor.vue';
import Workspace from './Workspace.vue';
import Account from './Account.vue';
import { ref, computed, nextTick, watch, provide } from 'vue';
import {
  ChevronsUpDown,
  ChevronDown,
  Search,
  Plus,
  X,
  Menu,
  Sun,
  Moon,
  PanelLeft,
  User,
} from 'lucide-vue-next';
import {
  names,
  icons,
  groups,
  prefs,
  page,
  go,
  mobile,
  toast,
  focusId,
  settingsOpen,
} from './ui';
import { company, count, db, session } from './state';
import { modal } from './actions';
const tabMemory = new Map();
provide('tabMemory', tabMemory);
const search = ref(),
  compact = ref(false),
  q = ref('');
const results = computed(() => {
  const s = q.value.trim().toLowerCase();
  return names
    .map((label, i) => ({ label, i }))
    .filter((x) => x.label.toLowerCase().includes(s));
});
watch(
  page,
  () =>
    nextTick(() =>
      document
        .querySelector('.chosen')
        ?.scrollIntoView({ block: 'nearest', inline: 'nearest' }),
    ),
  { immediate: true },
);
// Formulir tertutup saat pindah halaman. Sinkron agar formulir yang dibuka
// setelah go() tidak ikut tertutup.
watch(page, () => (modal.value = null), { flush: 'sync' });
function open(i) {
  go(i);
  q.value = '';
}
function focusSearch() {
  compact.value = false;
  if (matchMedia('(max-width: 900px)').matches) mobile.value = true;
  nextTick(() => search.value?.focus());
}
function close(i) {
  tabMemory.delete(i);
  prefs.tabs.splice(prefs.tabs.indexOf(i), 1);
  if (i === page.value) go(prefs.tabs.at(-1) ?? 0);
}
function width(x) {
  prefs.width = Math.max(218, Math.min(360, x));
}
window.onkeydown = (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    focusSearch();
  }
  if (e.key === 'Escape') mobile.value = false;
};
</script>
<template>
  <div
    class="shell"
    :class="{ dark: prefs.dark, compact, open: mobile }"
    :style="{ '--width': prefs.width + 'px' }"
  >
    <div v-if="mobile" class="shade" @click="mobile = false"></div>
    <aside>
      <header class="row">
        <button
          class="brand"
          @click="
            compact = !compact;
            mobile = false;
          "
          aria-label="Ubah sidebar"
        >
          <img src="/l.svg" width="25" /><b>Lajur</b></button
        ><button
          class="collapse icon"
          @click="
            compact = !compact;
            mobile = false;
          "
          aria-label="Tutup sidebar"
          title="Tutup sidebar"
        >
          <PanelLeft />
        </button>
      </header>
      <button
        class="field company"
        @click="
          mobile = false;
          settingsOpen = true;
        "
        :title="company"
      >
        <span>{{ company }}</span><small v-if="db.example">Demo</small
        ><ChevronsUpDown />
      </button>
      <label class="field search">
        <Search aria-hidden="true" />
        <input
          ref="search"
          v-model="q"
          placeholder="Cari menu"
          aria-label="Cari menu"
          @keydown.enter="results[0] && open(results[0].i)"
          @keydown.esc="q = ''"
        />
      </label>
      <nav>
        <template v-if="q.trim()">
          <button
            v-for="x in results"
            :key="x.i"
            :class="{ active: x.i === page }"
            @click="open(x.i)"
          >
            <component :is="icons[x.i]" /><span>{{ x.label }}</span>
          </button>
          <p v-if="!results.length" class="muted empty-note">
            Menu tidak ditemukan.
          </p>
        </template>
        <template v-else>
          <section v-for="(group, key) in groups" :key="key">
            <button class="group" @click="prefs.fold[key] = !prefs.fold[key]">
              {{ group
              }}<ChevronDown
                :style="{ transform: prefs.fold[key] ? 'rotate(-90deg)' : '' }"
              />
            </button>
            <template v-for="(name, i) in names" :key="i">
              <button
                v-if="
                  i >= +key &&
                  i < { 0: 3, 3: 5, 5: 10, 10: 14 }[key] &&
                  (!prefs.fold[key] || compact)
                "
                :title="name"
                :class="{ active: i === page }"
                @click="go(i)"
              >
                <component :is="icons[i]" /><span>{{ name }}</span
                ><small v-if="i === 0 && count">{{ count }}</small>
              </button>
            </template>
          </section>
        </template>
      </nav>
      <footer class="row">
        <button
          @click="
            mobile = false;
            settingsOpen = true;
          "
          title="Pengaturan"
          aria-label="Pengaturan"
        >
          <span class="avatar"><User /></span
          ><b>{{ session.owner ? 'Pemilik' : 'Staf' }}</b>
        </button>
        <button
          @click="prefs.dark = !prefs.dark"
          title="Ganti tema"
          aria-label="Ganti tema"
        >
          <Sun v-if="prefs.dark" /><Moon v-else />
        </button>
      </footer>
      <div
        class="drag"
        role="separator"
        tabindex="0"
        aria-label="Lebar sidebar"
        @dblclick="width(241)"
        @keydown.left="width(prefs.width - 10)"
        @keydown.right="width(prefs.width + 10)"
        @pointerdown="$event.target.setPointerCapture($event.pointerId)"
        @pointermove="
          (e) => e.target.hasPointerCapture(e.pointerId) && width(e.clientX)
        "
      ></div>
    </aside>
    <main>
      <div
        class="tabs"
        @wheel="
          (e) => {
            if (e.deltaY) e.currentTarget.scrollLeft += e.deltaY;
          }
        "
      >
        <button
          class="hamb"
          aria-label="Menu"
          @click="
            mobile = true;
            compact = false;
          "
        >
          <Menu />
        </button>
        <div
          class="tab"
          v-for="i in prefs.tabs"
          :key="i"
          :class="{ chosen: page === i }"
        >
          <button @click="go(i)">{{ names[i] }}</button><button
            class="x"
            v-if="prefs.tabs.length > 1"
            @click="close(i)"
            :aria-label="'Tutup ' + names[i]"
          >
            <X />
          </button>
        </div>
        <button title="Cari menu" aria-label="Cari menu" @click="focusSearch">
          <Plus />
        </button>
      </div>
      <div class="paper">
        <Editor />
        <Account v-if="settingsOpen" @close="settingsOpen = false" />
        <div class="view" v-show="!modal && !settingsOpen">
          <Workspace :key="page + ':' + focusId" />
        </div>
      </div>
    </main>
    <Transition name="toast">
      <div v-if="toast" :key="toast" class="toast" role="status">
        <span>{{ toast }}</span>
        <span class="toast-timer" aria-hidden="true"></span>
      </div>
    </Transition>
  </div>
</template>
