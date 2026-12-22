import { createApp } from './app.js'
import { config } from './config.js'

createApp().listen(config.port, () => {
  console.log(`Server chạy tại http://localhost:${config.port}`)
})
