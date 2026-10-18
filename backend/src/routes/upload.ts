import { randomUUID } from 'node:crypto'
import { Router } from 'express'
import multer from 'multer'
import { config } from '../config.js'
import { supabase } from '../config/supabase.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } })

// Upload 1 file (field "file") lên Supabase Storage
router.post('/', requireAuth, upload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Không có file' })

  const path = `${req.user!.id}/${randomUUID()}-${req.file.originalname}`
  const { error } = await supabase.storage
    .from(config.supabaseBucket)
    .upload(path, req.file.buffer, { contentType: req.file.mimetype })
  if (error) return res.status(500).json({ error: error.message })

  const { data } = supabase.storage.from(config.supabaseBucket).getPublicUrl(path)
  res.status(201).json({ path, url: data.publicUrl })
})

export default router
