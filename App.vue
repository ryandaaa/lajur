<script setup>
import Editor from './Editor.vue';
import { ref, computed, nextTick, watch } from 'vue';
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
} from './ui';
import Workspace from './Workspace.vue';
import Account from './Account.vue';
import { company, count, db, session } from './state';
const palette = ref(),
  settings = ref(),
  q = ref(''),
  input = ref(),
  compact = ref(false),
  index = ref(0);
const results = computed(() =>
  names
    .map((label, i) => ({ label, i }))
    .filter((x) => x.label.toLowerCase().includes(q.value.toLowerCase())),
);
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
function search() {
  if (document.querySelector('dialog[open]')) return;
  q.value = '';
  index.value = 0;
  palette.value.showModal();
  nextTick(() => input.value.focus());
}
function close(i) {
  prefs.tabs.splice(prefs.tabs.indexOf(i), 1);
  if (i === page.value) go(prefs.tabs.at(-1) ?? 0);
}
function width(x) {
  prefs.width = Math.max(218, Math.min(360, x));
}
window.onkeydown = (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    search();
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
          class="collapse"
          @click="
            compact = !compact;
            mobile = false;
          "
          title="Tutup sidebar"
        >
          <PanelLeft />
        </button>
      </header>
      <button
        class="field company"
        @click="
          mobile = false;
          settings.showModal();
        "
        :title="company"
      >
        <span>{{ company }}</span><small v-if="db.example">Demo</small
        ><ChevronsUpDown />
      </button>
      <button class="field muted" @click="search" title="Cari menu">
        <Search /><span>Cari menu</span><kbd>Ctrl K</kbd>
      </button>
      <nav>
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
      </nav>
      <footer class="row">
        <button @click="settings.showModal()" title="Pengaturan">
          <span class="avatar"></span
          ><b>{{ session.owner ? 'Pemilik' : 'Staf' }}</b></button
        ><button @click="prefs.dark = !prefs.dark" title="Ganti tema">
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
        <button title="Buka tab" @click="search"><Plus /></button>
      </div>
      <div class="paper"><Workspace :key="page + ':' + focusId" /></div>
    </main>
    <dialog ref="palette" @click.self="palette.close()">
      <div class="pad">
        <input
          ref="input"
          v-model="q"
          placeholder="Cari menu…"
          @input="index = 0"
          @keydown.down.prevent="
            index = Math.max(0, Math.min(index + 1, results.length - 1))
          "
          @keydown.up.prevent="index = Math.max(0, index - 1)"
          @keydown.enter="
            results[index] && (go(results[index].i), palette.close())
          "
        />
        <button
          v-for="(x, j) in results"
          :key="x.i"
          class="option"
          :class="{ sel: j === index }"
          @click="
            go(x.i);
            palette.close();
          "
        >
          <component :is="icons[x.i]" />{{ x.label }}
        </button>
        <p v-if="!results.length">Menu tidak ditemukan.</p>
      </div>
    </dialog>
    <Editor />
    <dialog ref="settings"><Account @close="settings.close()" /></dialog>
    <div class="toast" role="status" v-if="toast" :key="toast">{{ toast }}</div>
  </div>
</template>
