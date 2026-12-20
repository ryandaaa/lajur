import { ref, reactive, watch } from 'vue'
import {
  Inbox,
  Zap,
  Calendar,
  File,
  Boxes,
  ShoppingCart,
  ShoppingBag,
  Box,
  Users,
  Store,
  BookOpen,
  Landmark,
  ArrowLeftRight,
  ChartColumn,
} from 'lucide-vue-next'
export const names =
  'Kotak masuk|Aktivitas|Kalender|Faktur jatuh tempo|Stok kritis|Penjualan|Pembelian|Persediaan|Pelanggan|Pemasok|Buku besar|Kas & bank|Rekonsiliasi|Laporan'.split(
    '|',
  )
export const icons = [
  Inbox,
  Zap,
  Calendar,
  File,
  Boxes,
  ShoppingCart,
  ShoppingBag,
  Box,
  Users,
  Store,
  BookOpen,
  Landmark,
  ArrowLeftRight,
  ChartColumn,
]
export const groups = {
  0: 'Ruang kerja',
  3: 'Favorit',
  5: 'Operasional',
  10: 'Keuangan',
}
const initial = { tabs: [0, 7, 10], width: 241, dark: false, fold: {} }
export const prefs = reactive(JSON.parse(localStorage.getItem('ui')) || initial)
watch(prefs, () => localStorage.setItem('ui', JSON.stringify(prefs)))
export const page = ref(0),
  mobile = ref(false),
  focusId = ref(''),
  toast = ref('')
let timer
export function notify(s) {
  toast.value = s
  clearTimeout(timer)
  timer = setTimeout(() => (toast.value = ''), 3000)
}
export function go(i, id = '') {
  if (!prefs.tabs.includes(i)) prefs.tabs.push(i)
  page.value = i
  focusId.value = id
  mobile.value = false
  document.title = names[i] + ' · Lajur'
  history.replaceState(null, '', '#' + i)
}
go(names[+location.hash.slice(1)] ? +location.hash.slice(1) : 0)
export function download(data, name, type = 'application/json') {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([data], { type }))
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 5000)
}
