import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import sharp from 'sharp'

const imagePath = process.argv[2]
if (!imagePath) {
  console.error('Usage: node --env-file=.env.local scripts/test-aliyun-image-generation.mjs <photo.jpg>')
  process.exit(2)
}

const apiKey = process.env.ALIYUN_API_KEY
const model = process.env.ALIYUN_IMAGE_MODEL
const endpoint = process.env.ALIYUN_IMAGE_API_URL || 'https://cn-beijing.maas.qianwenaiapi.com/api/v1/services/aigc/multimodal-generation/generation'
if (!apiKey || !model) throw new Error('本地 .env.local 缺少 ALIYUN_API_KEY 或 ALIYUN_IMAGE_MODEL。')

const source = await fs.readFile(imagePath)
const optimized = await sharp(source)
  .rotate()
  .resize({ width: 1100, height: 1100, fit: 'inside', withoutEnlargement: true })
  .jpeg({ quality: 80, mozjpeg: true })
  .toBuffer()
const imageDataUrl = `data:image/jpeg;base64,${optimized.toString('base64')}`

const promptSource = await fs.readFile(new URL('../lib/prompts/watercolor-image-edit.ts', import.meta.url), 'utf8')
const promptMatch = promptSource.match(/export const watercolorImageEditPrompt = `([\s\S]*?)`\.trim\(\)/)
if (!promptMatch) throw new Error('無法讀取專案水彩提示詞。')
const prompt = promptMatch[1].trim()

console.log(`Preflight OK: model=${model}, input=${optimized.byteLength} bytes, endpoint=${new URL(endpoint).host}`)
const response = await fetch(endpoint, {
  method: 'POST',
  headers: { authorization: `Bearer ${apiKey}`, 'content-type': 'application/json' },
  body: JSON.stringify({
    model,
    input: { messages: [{ role: 'user', content: [{ image: imageDataUrl }, { text: prompt }] }] },
    parameters: { prompt_extend: true, size: '1024*1280', n: 1, response_format: 'b64_json', watermark: false },
  }),
  signal: AbortSignal.timeout(600_000),
})

const requestId = response.headers.get('x-request-id')
if (!response.ok) {
  const details = await response.text()
  let message = details
  try {
    const payload = JSON.parse(details)
    message = payload.message || payload.error?.message || details
  } catch { /* Keep plain text. */ }
  console.error(`API failed: status=${response.status}, request_id=${requestId || 'none'}, message=${message.slice(0, 600)}`)
  process.exit(1)
}

const payload = await response.json()
if (payload.code) throw new Error(`API failed: ${payload.code}: ${payload.message || ''}; request_id=${payload.request_id || requestId || 'none'}`)
const imageData = payload.output?.choices?.[0]?.message?.content?.find((part) => part.image)?.image
if (!imageData) throw new Error(`API returned no image; request_id=${payload.request_id || requestId || 'none'}`)

const bytes = imageData.startsWith('data:')
  ? Buffer.from(imageData.slice(imageData.indexOf(',') + 1), 'base64')
  : Buffer.from(await (await fetch(imageData, { signal: AbortSignal.timeout(120_000) })).arrayBuffer())
const outputPath = path.join(os.tmpdir(), 'lin-watercolor-api-test.png')
await fs.writeFile(outputPath, bytes)
console.log(`Generation succeeded: ${bytes.byteLength} bytes, request_id=${payload.request_id || requestId || 'none'}`)
console.log(`Output: ${outputPath}`)
