import { ref, reactive, watch, inject, onBeforeUnmount } from 'vue'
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
  toast = ref(''),
  settingsOpen = ref(false)
let timer
export function notify(s) {
  toast.value = s
  clearTimeout(timer)
  timer = setTimeout(() => (toast.value = ''), 3000)
}
export function rememberTab(fields) {
  const tabs = inject('tabMemory')
  const key = page.value
  const saved = tabs.get(key)
  if (saved && !focusId.value) {
    for (const [name, field] of Object.entries(fields)) field.value = saved[name]
  }
  onBeforeUnmount(() => {
    if (!prefs.tabs.includes(key)) return
    const values = {}
    for (const [name, field] of Object.entries(fields)) values[name] = field.value
    tabs.set(key, values)
  })
}

export function go(i, id = '') {
  if (page.value === i && !id && prefs.tabs.includes(i)) {
    mobile.value = settingsOpen.value = false
    return
  }
  history.pushState({ id }, '', '#' + i)
  activate(i, id)
}

function activate(i, id) {
  if (!prefs.tabs.includes(i)) prefs.tabs.push(i)
  page.value = i
  focusId.value = id
  mobile.value = false
  settingsOpen.value = false
  document.title = 'Lajur ' + names[i]
}

function restoreRoute() {
  const i = Number(location.hash.slice(1))
  activate(names[i] ? i : 0, history.state?.id ?? '')
}
restoreRoute()
history.replaceState(history.state, '', '#' + page.value)
window.addEventListener('popstate', restoreRoute)
export function download(data, name, type = 'application/json') {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([data], { type }))
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 5000)
}
