<script setup>
import { ref } from 'vue';
import { db, save, session, api } from './state';
import { empty, demo, day, validate } from './model';
import { download, notify } from './ui';
import { ChevronDown } from 'lucide-vue-next';
const emit = defineEmits(['close']);
const name = ref(db.name),
  email = ref(''),
  password = ref(''),
  error = ref(''),
  pending = ref(null),
  staffOpen = ref(false);
const legacy = localStorage.getItem('lajur-v1');
function ask(message, label, action) {
  error.value = '';
  pending.value = { message, label, action };
}
function cancel() {
  pending.value = null;
}
async function run() {
  const { action } = pending.value;
  pending.value = null;
  await action();
}
async function replace(d) {
  if (await save({ op: 'restore', v: d })) location.reload();
  else error.value = 'Gagal menyimpan. Muat ulang halaman dan periksa koneksi.';
}
async function restore(e) {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  let d;
  try {
    d = JSON.parse(await file.text());
    validate(d);
  } catch {
    error.value = 'Berkas cadangan tidak valid';
    return;
  }
  ask(
    'Ganti seluruh data usaha di server? Unduh cadangan dulu jika masih diperlukan.',
    'Ganti data',
    () => replace(d),
  );
}
function startEmpty() {
  const n = name.value.trim();
  if (!n) return;
  ask('Semua transaksi, produk, dan kontak akan dihapus.', 'Mulai kosong', () =>
    replace(empty(n)),
  );
}
function loadDemo() {
  ask('Data usaha saat ini diganti dengan data contoh.', 'Muat contoh', () =>
    replace(demo()),
  );
}
function importLegacy() {
  let d;
  try {
    d = JSON.parse(legacy);
    validate(d);
  } catch {
    error.value = 'Data lama browser ini tidak valid';
    return;
  }
  ask(
    'Data lama dari browser ini menggantikan data usaha di server.',
    'Impor data',
    () => replace(d),
  );
}
async function logout() {
  try {
    await api('logout', {});
    location.reload();
  } catch (e) {
    error.value = e.message;
  }
}
async function rename() {
  error.value = '';
  if (await save({ op: 'rename', v: { name: name.value } })) emit('close');
  else error.value = 'Gagal menyimpan. Muat ulang.';
}
async function addStaff() {
  error.value = '';
  try {
    await api('staff', {
      business: session.value.business,
      email: email.value,
      password: password.value,
    });
    session.value.staff.push(email.value.toLowerCase().trim());
    email.value = password.value = '';
    notify('Staf ditambahkan');
  } catch (e) {
    error.value = e.message;
  }
}
async function removeStaff(address) {
  error.value = '';
  try {
    await api('remove', { email: address, business: session.value.business });
    session.value.staff = session.value.staff.filter((x) => x !== address);
    notify('Akses staf dicabut');
  } catch (e) {
    error.value = e.message;
  }
}
</script>
<template>
  <section class="pad stack account">
    <div class="row">
      <h2>Pengaturan usaha</h2>
      <button class="btn" @click="emit('close')">Tutup</button>
    </div>
    <p class="muted">
      {{ session.email }}, {{ session.owner ? 'Pemilik' : 'Staf' }}
    </p>
    <div class="row wrap">
      <p>Data disimpan di server. Muat ulang untuk melihat perubahan perangkat lain.</p>
      <button class="btn" @click="logout">Keluar</button>
    </div>
    <p v-if="error" class="warning" role="alert">{{ error }}</p>
    <div v-if="pending" class="pending stack" role="group" aria-label="Konfirmasi">
      <p>{{ pending.message }}</p>
      <div class="row wrap">
        <button class="btn" @click="cancel">Batal</button>
        <button class="primary" @click="run">{{ pending.label }}</button>
      </div>
    </div>
    <template v-if="session.owner">
      <button
        class="disclosure"
        :aria-expanded="staffOpen"
        @click="staffOpen = !staffOpen"
      >
        <span>Kelola staf</span>
        <ChevronDown :class="{ turn: staffOpen }" aria-hidden="true" />
      </button>
      <div v-if="staffOpen" class="stack">
        <form class="stack" novalidate @submit.prevent="addStaff">
          <p class="muted">Staf dapat membaca data dan mencatat transaksi usaha.</p>
          <label class="field-label">
            <span>Email staf</span>
            <input v-model="email" type="email" autocomplete="off" required />
          </label>
          <label class="field-label">
            <span>Sandi staf</span>
            <input
              v-model="password"
              type="password"
              minlength="12"
              autocomplete="new-password"
              placeholder="Minimal 12 karakter"
              required
            />
          </label>
          <div>
            <button class="btn">Tambah staf</button>
          </div>
        </form>
        <div class="row" v-for="e in session.staff" :key="e">
          <span>{{ e }}</span>
          <button
            class="btn"
            @click="
              ask('Cabut akses ' + e + '? Staf ini langsung keluar.', 'Cabut akses', () => removeStaff(e))
            "
          >
            Cabut akses
          </button>
        </div>
      </div>
      <label class="field-label">
        <span>Nama usaha</span>
        <input v-model.trim="name" maxlength="50" />
      </label>
      <div>
        <button class="primary" :disabled="!name.trim()" @click="rename">
          Ganti nama
        </button>
      </div>
      <div class="row wrap">
        <button
          class="btn"
          @click="download(JSON.stringify(db), 'Lajur-' + day() + '.json')"
        >
          Unduh cadangan JSON
        </button>
        <label class="btn file-btn">
          <span>Pulihkan cadangan</span>
          <input type="file" accept=".json" class="sr-only" @change="restore" />
        </label>
      </div>
      <div class="row wrap">
        <button class="btn" @click="startEmpty">Mulai kosong dengan nama ini</button>
        <button class="btn" @click="loadDemo">Muat ulang data contoh</button>
        <button v-if="legacy" class="btn" @click="importLegacy">
          Impor data lama browser ini
        </button>
      </div>
    </template>
  </section>
</template>
