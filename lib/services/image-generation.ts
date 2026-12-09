'use server'

/** Provider-neutral contract for turning LIN's original photo into artwork. */
export type WatercolorGenerationInput = {
  originalPhotoUrl: string
  cocktailName: string
  prompt?: string
}

export type WatercolorGenerationResult = {
  storagePath: string
  mimeType: string
  width: number | null
  height: number | null
  altText: string
}

/**
 * The concrete model provider is intentionally injected through an HTTP
 * adapter. This keeps the Studio independent from any vendor SDK while the
 * provider decision is finalized. The adapter must return a Storage path,
 * rather than a browser data URL.
 */
export async function generateWatercolorFromOriginal(
  input: WatercolorGenerationInput,
): Promise<WatercolorGenerationResult> {
  const endpoint = process.env.IMAGE_GENERATION_API_URL
  const token = process.env.IMAGE_GENERATION_API_KEY
  if (!endpoint || !token) {
    throw new Error('尚未設定水彩生成模型服务。请配置 IMAGE_GENERATION_API_URL 与 IMAGE_GENERATION_API_KEY。')
  }

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify({
      image_url: input.originalPhotoUrl,
      prompt: input.prompt ?? `Transform this cocktail photo into a restrained watercolor illustration for LIN Cocktail Archive. Cocktail: ${input.cocktailName}. Preserve the glass silhouette, liquid color, garnish, and composition. No text, no logo, no watermark.`,
    }),
  })
  if (!response.ok) throw new Error(`水彩生成服务失败（${response.status}）。`)
  const result = (await response.json()) as Partial<WatercolorGenerationResult>
  if (!result.storagePath || !result.mimeType) throw new Error('水彩生成服务返回了无效结果。')
  return {
    storagePath: result.storagePath,
    mimeType: result.mimeType,
    width: result.width ?? null,
    height: result.height ?? null,
    altText: result.altText ?? `${input.cocktailName} 的水彩插画`,
  }
}
