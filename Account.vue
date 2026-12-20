<script setup>
import { ref } from 'vue';
import { db, save, session, api } from './state';
import { empty, demo, day, validate } from './model';
import { download, notify } from './ui';
const emit = defineEmits(['close']);
const name = ref(db.name);
async function replace(d) {
  validate(d);
  if (
    confirm(
      'Ganti seluruh data usaha di server? Unduh cadangan dulu jika masih diperlukan.',
    )
  ) {
    if (await save({ op: 'restore', v: d })) location.reload();
    else alert('Gagal menyimpan. Muat ulang halaman dan periksa koneksi.');
  }
}
async function restore(e) {
  try {
    const d = JSON.parse(await e.target.files[0].text());
    validate(d);
    await replace(d);
  } catch {
    alert('Berkas cadangan tidak valid');
  } finally {
    e.target.value = '';
  }
}
const legacy = localStorage.getItem('lajur-v1'),
  email = ref(''),
  password = ref(''),
  error = ref('');
async function logout() {
  try {
    await api('logout', {});
    location.reload();
  } catch (e) {
    error.value = e.message;
  }
}
async function rename() {
  if (await save({ op: 'rename', v: { name: name.value } })) emit('close');
  else error.value = 'Gagal menyimpan. Muat ulang.';
}
async function addStaff() {
  try {
    await api('staff', {
      business: session.value.business,
      email: email.value,
      password: password.value,
    });
    session.value.staff.push(email.value.toLowerCase().trim());
    email.value = password.value = error.value = '';
  } catch (e) {
    error.value = e.message;
  }
}
async function remove(email) {
  if (!confirm('Cabut akses ' + email + '?')) return;
  try {
    await api('remove', { email, business: session.value.business });
    session.value.staff = session.value.staff.filter((x) => x !== email);
  } catch (e) {
    error.value = e.message;
  }
}
</script>
<template>
  <div class="pad stack">
    <div class="row">
      <h2>Pengaturan usaha</h2>
      <button @click="emit('close')">Tutup</button>
    </div>
    <p>{{ session.email }} · {{ session.owner ? 'Pemilik' : 'Staf' }}</p>
    <button class="btn" @click="logout">Keluar</button>
    <p>
      Data disimpan di server. Muat ulang untuk melihat perubahan perangkat
      lain.
    </p>
    <p v-if="error" class="warning">{{ error }}</p>
    <template v-if="session.owner">
      <details>
        <summary>Kelola staf</summary>
        <form class="stack" @submit.prevent="addStaff">
          <p>Staf dapat membaca data dan mencatat transaksi usaha.</p>
          <input
            v-model="email"
            placeholder="Email staf"
            type="email"
            required
          />
          <input
            v-model="password"
            placeholder="Sandi staf, minimal 12 karakter"
            type="password"
            minlength="12"
            required
            autocomplete="new-password"
          />
          <button class="btn">Tambah staf</button>
        </form>
        <div class="row" v-for="e in session.staff">
          {{ e }}<button @click="remove(e)">Cabut akses</button>
        </div>
      </details>
      <label>Nama usaha<input v-model.trim="name" maxlength="50" /></label
      ><button class="primary" :disabled="!name" @click="rename">
        Ganti nama
      </button>
      <button
        class="btn"
        @click="download(JSON.stringify(db), 'Lajur-' + day() + '.json')"
      >
        Unduh cadangan JSON
      </button>
      <label
        >Pulihkan cadangan<input type="file" accept=".json" @change="restore"
      /></label>
      <button class="btn" @click="name && replace(empty(name))">
        Mulai kosong dengan nama ini</button
      ><button @click="replace(demo())">Muat ulang data contoh</button>
      <button class="btn" v-if="legacy" @click="replace(JSON.parse(legacy))">
        Impor data lama browser ini
      </button>
    </template>
  </div>
</template>
