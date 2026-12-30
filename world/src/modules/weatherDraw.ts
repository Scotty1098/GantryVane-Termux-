import { placeWeather, type WeatherWorld } from '../lib/worldWeather'

export function drawWeather(ctx: CanvasRenderingContext2D, world: WeatherWorld, width: number, height: number, now: number, motion: boolean) {
  const place = placeWeather(world)
  if (!place) return
  const kind = place.kind
  ctx.save()
  if (kind === 'Heavy Rainstorm & Thunder' || kind === 'Winter Blizzard / Snowstorm' || kind === 'Dense Fog' || kind === 'Desert Dust Storm / Haboob') {
    ctx.fillStyle = kind === 'Desert Dust Storm / Haboob' ? 'rgba(196, 132, 64, 0.22)' : kind === 'Winter Blizzard / Snowstorm' ? 'rgba(150, 190, 230, 0.2)' : 'rgba(20, 32, 48, 0.28)'
    ctx.fillRect(0, 0, width, height)
  }
  if (kind === 'Heat Wave') {
    ctx.fillStyle = 'rgba(240, 180, 70, 0.12)'
    ctx.fillRect(0, 0, width, height)
  }
  if (kind === 'Clearing Rainbow') {
    ctx.strokeStyle = 'rgba(240, 140, 160, 0.7)'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.arc(width * 0.5, height * 0.72, Math.min(width, height) * 0.28, Math.PI, 0)
    ctx.stroke()
  }
  if (kind === 'Heavy Rainstorm & Thunder') {
    const glow = motion ? 0.16 + (Math.sin(now / 1400) + 1) * 0.04 : 0.18
    ctx.fillStyle = `rgba(220, 230, 255, ${glow})`
    ctx.beginPath()
    ctx.ellipse(width * 0.7, height * 0.18, 46, 16, 0, 0, Math.PI * 2)
    ctx.fill()
  }
  if (motion && kind === 'Winter Blizzard / Snowstorm') {
    ctx.fillStyle = 'rgba(236, 246, 255, 0.7)'
    for (let i = 0; i < 16; i += 1) {
      const x = (i * 41 + now / 40) % width
      const y = (i * 29 + now / 28) % height
      ctx.fillRect(x, y, 2, 2)
    }
  }
  if (motion && (kind === 'Light Rain / Drizzle' || kind === 'Heavy Rainstorm & Thunder' || kind === 'Coastal Squall')) {
    ctx.strokeStyle = 'rgba(190, 220, 255, 0.45)'
    for (let i = 0; i < 18; i += 1) {
      const x = (i * 37 + now / 30) % width
      const y = (i * 53 + now / 18) % height
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x - 4, y + 10)
      ctx.stroke()
    }
  }
  if (!motion && kind !== 'Sunny & Clear') {
    ctx.fillStyle = 'rgba(8, 16, 24, 0.55)'
    ctx.fillRect(8, 8, 168, 22)
    ctx.fillStyle = '#f4f7fb'
    ctx.font = '12px sans-serif'
    ctx.fillText(kind.slice(0, 22), 14, 23)
  }
  ctx.restore()
}
