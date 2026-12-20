<script setup>
import { ref, onMounted } from 'vue';
import { session, load, api } from './state';
import { Check } from 'lucide-vue-next';
import App from './App.vue';
const register = ref(false),
  pending = ref(true),
  error = ref(''),
  email = ref(''),
  password = ref(''),
  name = ref(''),
  demo = ref(false);
onMounted(async () => {
  try {
    await load();
  } catch (e) {
    if (e.message !== 'Silakan masuk kembali.') error.value = e.message;
  } finally {
    pending.value = false;
  }
});
async function submit() {
  error.value = '';
  if (register.value && !name.value.trim()) {
    error.value = 'Isi nama usaha.';
    return;
  }
  pending.value = true;
  try {
    await api(register.value ? 'register' : 'login', {
      email: email.value,
      password: password.value,
      name: name.value,
      demo: demo.value,
    });
    password.value = '';
    await load();
  } catch (e) {
    error.value = e.message;
  } finally {
    pending.value = false;
  }
}
</script>
<template>
  <App v-if="session" />
  <div v-else class="shell gate">
    <form class="pad stack" novalidate @submit.prevent="submit">
      <div class="brand" style="display: flex; gap: 10px">
        <img src="/l.svg" width="26" /> Lajur
      </div>
      <h1>{{ register ? 'Daftarkan usaha' : 'Masuk ke ruang kerja' }}</h1>
      <label v-if="register"
        >Nama usaha<input v-model.trim="name" required maxlength="60"
      /></label>
      <label
        >Email<input
          v-model.trim="email"
          type="email"
          autocomplete="username"
          required
      /></label>
      <label
        >Kata sandi<input
          v-model="password"
          type="password"
          minlength="12"
          maxlength="200"
          :autocomplete="register ? 'new-password' : 'current-password'"
          placeholder="Minimal 12 karakter"
          required
      /></label>
      <label class="check">
        <input v-model="demo" type="checkbox" class="sr-only" />
        <span class="box" aria-hidden="true"><Check v-if="demo" /></span>
        <span>Mulai dengan contoh Toko Sinar Jaya</span>
      </label>
      <p v-if="error" role="alert" class="warning">{{ error }}</p>
      <button class="primary" :disabled="pending">
        {{ pending ? 'Memproses' : register ? 'Buat akun' : 'Masuk' }}
      </button>
      <button
        type="button"
        @click="
          register = !register;
          error = '';
        "
      >
        {{ register ? 'Sudah punya akun? Masuk' : 'Daftarkan usaha baru' }}
      </button>
    </form>
  </div>
</template>
<style>
.gate {
  display: grid;
  place-items: center;
  overflow: auto;
}
.gate form {
  background: var(--paper);
  border: 1px solid var(--line);
  width: min(410px, 94vw);
  border-radius: 18px;
  padding: 30px;
  box-shadow: 0 14px 50px #152c4310;
}
.gate button {
  justify-content: center;
}
</style>
