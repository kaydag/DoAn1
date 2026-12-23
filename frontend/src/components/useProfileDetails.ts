import { useEffect, useState } from 'react'
import { readPhoto, readProfile, type ProfileDetails } from '../services/profileService'

export function usePhoto(source: string | File | null) {
  const [photo, setPhoto] = useState<{ source: string | File; url: string } | null>(null)
  useEffect(() => {
    if (!source) return
    let active = true
    let url = ''
    const request = typeof source === 'string' ? readPhoto(source) : Promise.resolve(source)
    request.then(blob => {
      if (!active) return
      url = URL.createObjectURL(blob)
      setPhoto({ source, url })
    }).catch(() => {
      if (active) setPhoto({ source, url: '' })
    })
    return () => {
      active = false
      if (url) URL.revokeObjectURL(url)
    }
  }, [source])
  return photo?.source === source ? photo.url : undefined
}

export function useProfileDetails(userId: string) {
  const [details, setDetails] = useState<ProfileDetails | null>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let active = true
    readProfile(userId).then(result => {
      if (!active) return
      setDetails(result)
      setStatus('ready')
    }).catch(() => {
      if (active) setStatus('error')
    })
    return () => { active = false }
  }, [userId, attempt])
  const avatar = usePhoto(details?.avatar_path ?? null)
  function retry() {
    setStatus('loading')
    setAttempt(n => n + 1)
  }
  return { details, setDetails, status, retry, avatar, userId }
}

export type ProfileContext = ReturnType<typeof useProfileDetails> & { setup?: boolean }
