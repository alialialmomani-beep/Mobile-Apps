/// <reference lib="WebWorker" />

import { BackgroundSyncPlugin } from 'workbox-background-sync'
import { clientsClaim } from 'workbox-core'
import { cleanupOutdatedCaches, precacheAndRoute } from 'workbox-precaching'
import { registerRoute, setDefaultHandler } from 'workbox-routing'
import { NetworkFirst, StaleWhileRevalidate } from 'workbox-strategies'

declare const self: ServiceWorkerGlobalScope & typeof globalThis
declare const __WB_MANIFEST: Array<string | { url: string; revision: string }>

clientsClaim()
cleanupOutdatedCaches()
precacheAndRoute(self.__WB_MANIFEST)

const backgroundSync = new BackgroundSyncPlugin('whereis-sync-queue', {
  maxRetentionTime: 24 * 60,
})

registerRoute(
  ({ request }) => request.method === 'POST' && request.url.includes('/autosense'),
  new NetworkFirst({
    cacheName: 'whereis-autosense',
    plugins: [backgroundSync],
  }),
)

registerRoute(
  ({ request }) => request.destination === 'image',
  new StaleWhileRevalidate({ cacheName: 'whereis-images' }),
)

setDefaultHandler(new NetworkFirst())

self.addEventListener('push', (event) => {
  const data = event.data?.json() ?? {}
  const title = data.title || 'WhereIs Pro reminder'
  const body =
    data.body || 'Double-check your essentials before leaving: keys, wallet, phone.'

  event.waitUntil(
    self.registration.showNotification(
      title,
      {
        body,
        icon: '/icon.svg',
        badge: '/icon.svg',
        data,
        vibrate: [80, 30, 80],
      } as NotificationOptions & { vibrate?: number[] },
    ),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  event.waitUntil(
    self.clients.matchAll({ type: 'window' }).then((clientsArr) => {
      const focusedClient = clientsArr.find((client) => 'focus' in client)
      if (focusedClient?.url) {
        return focusedClient.focus()
      }
      return self.clients.openWindow('/')
    }),
  )
})
