import { NextRequest, NextResponse } from 'next/server'

const MUSICGPT_API_KEY = process.env.MUSICGPT_API_KEY
const MUSICGPT_BASE = 'https://api.musicgpt.com/api/public/v1'

export async function GET(req: NextRequest) {
  const conversionId = req.nextUrl.searchParams.get('id')
  if (!conversionId) {
    return NextResponse.json({ error: 'id manquant' }, { status: 400 })
  }

  const url = `${MUSICGPT_BASE}/byId?conversionType=REMIX&task_id=${conversionId}`
  const res = await fetch(url, {
    headers: { Authorization: MUSICGPT_API_KEY! }
  })

  const raw = await res.text()
  console.log('[status] HTTP', res.status, url, '→', raw.slice(0, 500))

  let data: { success?: boolean; conversion?: { status?: string; conversion_path_1?: string } }
  try { data = JSON.parse(raw) } catch { return NextResponse.json({ done: false, status: 'parse_error' }) }

  const conversion = data.conversion
  if (!conversion) return NextResponse.json({ done: false, status: 'pending' })

  if (conversion.status === 'COMPLETED' && conversion.conversion_path_1) {
    return NextResponse.json({ done: true, audioUrl: conversion.conversion_path_1 })
  }

  if (conversion.status === 'FAILED' || conversion.status === 'ERROR') {
    return NextResponse.json({ done: true, error: 'Génération échouée' })
  }

  return NextResponse.json({ done: false, status: conversion.status })
}
