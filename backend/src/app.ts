import cors from 'cors'
import express from 'express'
import { default as helmet } from 'helmet'
import morgan from 'morgan'
import { config } from './config.js'
import { errorHandler, notFoundHandler } from './errors.js'
import adminRouter from './routes/admin/index.js'
import meRouter from './routes/me.js'
import productRouter from './routes/product.routes.js'
import productRequestRouter from './routes/productRequest.routes.js'
import scanRouter from './routes/scan.routes.js'
import scanHistoryRouter from './routes/scanHistory.routes.js'
import uploadRouter from './routes/upload.js'

// Tạo Express app (tách khỏi server.ts để test bằng supertest)
export function createApp(extra?: (app: express.Express) => void) {
  const app = express()
  app.set('trust proxy', config.trustProxy)

  app.use(helmet())
  app.use(cors({ origin: config.corsOrigin }))
  app.use(express.json())
  if (process.env.NODE_ENV !== 'test') app.use(morgan('dev'))

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' })
  })
  app.use('/api/me', meRouter)
  app.use('/api/upload', uploadRouter)
  app.use('/api/scan', scanRouter)
  app.use('/api/scans', scanHistoryRouter)
  app.use('/api/products', productRouter)
  app.use('/api/product-requests', productRequestRouter)
  app.use('/api/admin', adminRouter)

  extra?.(app)

  app.use(notFoundHandler)
  app.use(errorHandler)
  return app
}
