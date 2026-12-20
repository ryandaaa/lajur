<script setup>
import { ref } from 'vue';
import { db, save } from './state';
import { empty, demo, day, validate } from './model';
import { download, notify } from './ui';
const emit = defineEmits(['close']);
const name = ref(db.name);
function replace(d) {
  validate(d);
  if (
    confirm(
      'Ganti seluruh data lokal? Unduh cadangan dulu jika masih diperlukan.',
    )
  ) {
    if (save((c) => Object.assign(c, JSON.parse(JSON.stringify(d)))))
      location.reload();
    else
      alert('Gagal menyimpan. Periksa kapasitas browser atau muat ulang tab.');
  }
}
async function restore(e) {
  try {
    const d = JSON.parse(await e.target.files[0].text());
    validate(d);
    replace(d);
  } catch {
    alert('Berkas cadangan tidak valid');
  } finally {
    e.target.value = '';
  }
}
</script>
<template>
  <div class="pad stack">
    <div class="row">
      <h2>Pengaturan usaha</h2>
      <button @click="emit('close')">Tutup</button>
    </div>
    <p v-if="db.example" class="warning">
      Mode demo. Untuk data asli, isi nama usaha lalu pilih Mulai kosong.
    </p>
    <p>
      Data hanya tersimpan di browser ini. Simpan cadangan sebelum menghapus
      data situs atau berpindah perangkat.
    </p>
    <label>Nama usaha<input v-model.trim="name" maxlength="50" /></label
    ><button
      class="primary"
      :disabled="!name"
      @click="save((d) => (d.name = name)) && emit('close')"
    >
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
  </div>
</template>
