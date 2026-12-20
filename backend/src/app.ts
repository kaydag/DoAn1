import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import morgan from 'morgan'
import { config } from './config.js'
import { errorHandler, notFoundHandler } from './errors.js'
import meRouter from './routes/me.js'
import uploadRouter from './routes/upload.js'

// Tạo Express app (tách khỏi server.ts để test bằng supertest)
export function createApp(extra?: (app: express.Express) => void) {
  const app = express()

  app.use(helmet())
  app.use(cors({ origin: config.corsOrigin }))
  app.use(express.json())
  if (process.env.NODE_ENV !== 'test') app.use(morgan('dev'))

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' })
  })
  app.use('/api/me', meRouter)
  app.use('/api/upload', uploadRouter)

  extra?.(app)

  app.use(notFoundHandler)
  app.use(errorHandler)
  return app
}
