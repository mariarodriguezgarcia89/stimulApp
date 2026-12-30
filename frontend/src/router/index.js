// Define las rutas de la app; las marcadas con requiresAuth redirigen al login si no hay sesión activa
import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { renovarSesion } from '@/services/sesionRecordada'
import LoginView from '../views/LoginView.vue'
import RegistroView from '@/views/RegistroView.vue'
import RecuperarView from '@/views/RecuperarView.vue'
import RestablecerView from '@/views/RestablecerView.vue'
import PrivacidadView from '@/views/PrivacidadView.vue'
import ConsentimientoView from '@/views/ConsentimientoView.vue'
import CuidadorView from '@/views/CuidadorView.vue'
import EntrarCuidadorView from '@/views/EntrarCuidadorView.vue'
import PersonasCuidadorView from '@/views/PersonasCuidadorView.vue'
import RegistroCuidadorView from '@/views/RegistroCuidadorView.vue'
import DatosPersonaView from '@/views/DatosPersonaView.vue'
import ResultadosCuidadorView from '@/views/ResultadosCuidadorView.vue'
import PerfilView from '@/views/PerfilView.vue'
import MenuView from '@/views/MenuView.vue'
import RefranView from '@/views/RefranView.vue'
import MemoryView from '@/views/MemoryView.vue'
import IntrusoView from '@/views/IntrusoView.vue'
import CompraView from '@/views/CompraView.vue'
import PasosView from '@/views/PasosView.vue'
import EstadisticasView from '@/views/EstadisticasView.vue'
import SesionCompletadaView from '@/views/SesionCompletadaView.vue'
import NoEncontradaView from '@/views/NoEncontradaView.vue'

const DIFICULTADES = ['facil', 'dificil']

// Los juegos solo se abren con una dificultad conocida; si no, se vuelve al menú
function exigirDificultad(to) {
  if (!DIFICULTADES.includes(to.query.dificultad)) return { name: 'Menu' }
}

// Un JWT caducado no sirve: mejor saberlo antes de entrar que esperar al 401
function tokenVigente(token) {
  if (!token) return false
  try {
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')))
    return !payload.exp || payload.exp * 1000 > Date.now()
  } catch {
    return false
  }
}

// Rutas públicas y protegidas de la aplicación
const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/login',
      name: 'Login',
      component: LoginView,
      meta: { soloInvitado: true }
    },
    {
      path: '/',
      redirect: '/login'
    },
    {
      path: '/registro',
      name: 'Registro',
      component: RegistroView,
      meta: { soloInvitado: true }
    },
    {
      path: '/recuperar',
      name: 'Recuperar',
      component: RecuperarView,
      meta: { soloInvitado: true }
    },
    {
      // Enlace del correo. Se abre también con la sesión iniciada
      path: '/restablecer',
      name: 'Restablecer',
      component: RestablecerView
    },
    {
      path: '/privacidad',
      name: 'Privacidad',
      component: PrivacidadView
    },
    {
      // Aceptar la política de privacidad (cuentas anteriores o política nueva)
      path: '/consentimiento',
      name: 'Consentimiento',
      component: ConsentimientoView,
      meta: { requiresAuth: true, cuentaPropia: true, sinConsentimiento: true }
    },
    {
      // Enlace de los correos al cuidador, que no tiene cuenta
      path: '/cuidador',
      name: 'Cuidador',
      component: CuidadorView
    },
    {
      path: '/cuidador/entrar',
      name: 'EntrarCuidador',
      component: EntrarCuidadorView
    },
    {
      // Tiene su propia sesión, que comprueba el servidor
      path: '/cuidador/personas',
      name: 'PersonasCuidador',
      component: PersonasCuidadorView
    },
    {
      path: '/cuidador/registro',
      name: 'RegistroCuidador',
      component: RegistroCuidadorView
    },
    {
      path: '/cuidador/personas/nueva',
      name: 'NuevaPersona',
      component: DatosPersonaView
    },
    {
      path: '/cuidador/personas/:id(\\d+)/datos',
      name: 'DatosPersona',
      component: DatosPersonaView
    },
    {
      path: '/cuidador/personas/:id(\\d+)',
      name: 'ResultadosCuidador',
      component: ResultadosCuidadorView
    },
    {
      path: '/perfil',
      name: 'Perfil',
      component: PerfilView,
      // Sin aceptar la política también se puede descargar los datos o eliminar la cuenta
      meta: { requiresAuth: true, cuentaPropia: true, cabecera: true, sinConsentimiento: true }
    },
    {
      path: '/menu',
      name: 'Menu',
      component: MenuView,
      meta: { requiresAuth: true, cabecera: true }
    },
    {
      path: '/juego/refran',
      name: 'Refran',
      component: RefranView,
      meta: { requiresAuth: true, cabecera: true },
      beforeEnter: exigirDificultad
    },
    {
      path: '/juego/memory',
      name: 'Memory',
      component: MemoryView,
      meta: { requiresAuth: true, cabecera: true },
      beforeEnter: exigirDificultad
    },
    {
      path: '/juego/intruso',
      name: 'Intruso',
      component: IntrusoView,
      meta: { requiresAuth: true, cabecera: true },
      beforeEnter: exigirDificultad
    },
    {
      path: '/juego/compra',
      name: 'Compra',
      component: CompraView,
      meta: { requiresAuth: true, cabecera: true },
      beforeEnter: exigirDificultad
    },
    {
      path: '/juego/pasos',
      name: 'Pasos',
      component: PasosView,
      meta: { requiresAuth: true, cabecera: true },
      beforeEnter: exigirDificultad
    },
    {
      path: '/sesion-completada',
      name: 'SesionCompletada',
      component: SesionCompletadaView,
      meta: { requiresAuth: true, cabecera: true }
    },
    {
      path: '/estadisticas',
      name: 'Estadisticas',
      component: EstadisticasView,
      meta: { requiresAuth: true, cuentaPropia: true, cabecera: true }
    },
    {
      path: '/:pathMatch(.*)*',
      name: 'NoEncontrada',
      component: NoEncontradaView
    }
  ],
})

// Guard global: sin sesión válida, las rutas protegidas llevan al login;
// con sesión, el login y el registro llevan directamente al menú
router.beforeEach(async (to) => {
    const authStore = useAuthStore()
    if (authStore.token && !tokenVigente(authStore.token)) {
        // Sin conexión se deja pasar: la sesión se renovará con la primera petición que llegue al servidor
        const resultado = authStore.recordada ? await renovarSesion() : 'caducada'
        if (resultado === 'caducada') {
            const { gestionada } = authStore
            if (gestionada) authStore.terminarConPersona()
            else authStore.logout()
            if (gestionada && to.meta.requiresAuth) return { name: 'PersonasCuidador' }
            if (to.meta.requiresAuth) return { name: 'Login', query: { sesion: 'caducada' } }
        }
    }
    // Con los juegos abiertos para otra persona, solo se juega: ni «Atrás» lleva a la lista del cuidador
    if (authStore.gestionada && to.name !== 'Privacidad' && (!to.meta.requiresAuth || to.meta.cuentaPropia)) {
        return { name: 'Menu' }
    }
    if (to.meta.requiresAuth && !authStore.token) {
        return { name: 'Login' }
    }
    if (to.meta.requiresAuth && authStore.faltaConsentimiento && !to.meta.sinConsentimiento) {
        return { name: 'Consentimiento' }
    }
    if (to.meta.soloInvitado && authStore.token) {
        return { name: 'Menu' }
    }
})

export default router
