export default {
  worker: {
    name: 'app-arpoflow',
    entrypoint: './arpoflow-worker.mjs',
    compatibilityDate: '2026-12-17',
    compatibilityFlags: ['nodejs_compat'],
    env: {
      DB: { type: 'd1', name: 'facilcred-marketplace-dados', id: '6b84a751-eece-4ee6-b86e-6b44e6c46885' },
      RESEND_API_KEY: { type: 'secret' },
      GROQ_API_KEY: { type: 'secret' },
      PAYSUITE_TOKEN: { type: 'secret' },
      PAYSUITE_WEBHOOK_SECRET: { type: 'secret' },
      YOUTUBE_CLIENT_ID: { type: 'secret' },
      YOUTUBE_CLIENT_SECRET: { type: 'secret' },
      YOUTUBE_REFRESH_TOKEN: { type: 'secret' },
      YOUTUBE_CHANNEL_ID: { type: 'secret' },
      MAIL_FROM: { type: 'text', value: 'FácilCred <no-reply@negobotmoz.online>' },
      SYNC_PASS: { type: 'text', value: 'Facilcred2026!' },
      ADMIN_EMAIL: { type: 'text', value: 'contacto.negobotmoz@gmail.com' },
    },
  },
};
