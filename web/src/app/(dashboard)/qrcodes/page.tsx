'use client'

import { useEffect, useState } from 'react'
import { Building2, Download, Printer, QrCode, ScanLine } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { IntroMetric, PageIntro } from '@/components/ui/page-intro'
import { RoleGuard } from '@/components/ui/role-guard'
import { api } from '@/lib/api'
import { roomTypeLabel } from '@/lib/utils'

interface Classroom {
  id: string
  name: string
  floor: number
  type: string
  building: { name: string }
}

export default function QrCodesPage() {
  const [classrooms, setClassrooms] = useState<Classroom[]>([])
  const [qrUrls, setQrUrls] = useState<Record<string, string>>({})

  useEffect(() => {
    let disposed = false
    const createdUrls: string[] = []

    async function load() {
      try {
        const data = await api.getClassrooms()
        if (disposed) return

        setClassrooms(data)

        const entries = await Promise.all(
          data.map(async (classroom) => {
            try {
              const url = await api.getQrCodeObjectUrl(classroom.id)
              return [classroom.id, url] as const
            } catch (error) {
              console.error(error)
              return [classroom.id, ''] as const
            }
          }),
        )

        if (disposed) {
          entries.forEach(([, url]) => url && URL.revokeObjectURL(url))
          return
        }

        const nextUrls = entries.reduce<Record<string, string>>((acc, [id, url]) => {
          if (url) {
            acc[id] = url
            createdUrls.push(url)
          }
          return acc
        }, {})

        setQrUrls(nextUrls)
      } catch (error) {
        console.error(error)
      }
    }

    load()

    return () => {
      disposed = true
      createdUrls.forEach((url) => URL.revokeObjectURL(url))
    }
  }, [])

  async function downloadQr(classroom: Classroom) {
    const qrUrl = qrUrls[classroom.id] || await api.getQrCodeObjectUrl(classroom.id)

    if (!qrUrls[classroom.id]) {
      setQrUrls((current) => ({ ...current, [classroom.id]: qrUrl }))
    }

    const link = document.createElement('a')
    link.href = qrUrl
    link.download = `qr-${classroom.name}.png`
    link.click()
  }

  return (
    <RoleGuard route="/qrcodes" roles={['ADMIN', 'TECHNICIAN']}>
    <div className="space-y-6">
      <PageIntro
        eyebrow="Puente físico-digital"
        title="Cada espacio obtiene una puerta directa al sistema"
        description="El QR conecta la puerta del aula con el activo interno. Es un detalle simple, pero en la demo se siente inmediato y profesional."
        aside={
          <div className="grid gap-4 sm:grid-cols-2">
            <IntroMetric label="QR listos" value={classrooms.length} />
            <IntroMetric label="Uso" value="Escanear y reportar" />
          </div>
        }
      />

      <section className="grid gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
        {classrooms.map((classroom) => (
          <Card key={classroom.id} className="rounded-xl border-border bg-card">
            <CardHeader>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <CardTitle className="text-stone-800">{classroom.name}</CardTitle>
                  <CardDescription className="mt-1 text-stone-500">{classroom.building.name} · Piso {classroom.floor}</CardDescription>
                </div>
                <Badge className="rounded-md bg-raised text-stone-700">{roomTypeLabel(classroom.type)}</Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-xl border border-border bg-raised p-4 sm:p-5">
                {qrUrls[classroom.id] ? (
                  <img src={qrUrls[classroom.id]} alt={`QR ${classroom.name}`} className="mx-auto aspect-square w-full max-w-[208px] rounded-xl bg-white p-3" />
                ) : (
                  <div className="mx-auto flex aspect-square w-full max-w-[208px] items-center justify-center rounded-xl bg-white p-3 text-sm text-stone-400">
                    Cargando QR...
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-warm-200 bg-warm-50 p-4 text-sm text-stone-600">
                <div className="flex items-center gap-2 text-warm-700">
                  <ScanLine className="h-4 w-4" />
                  Escaneo recomendado
                </div>
                <p className="mt-2 leading-6">Pega este código en la entrada del espacio para abrir el mapa del aula y seleccionar el activo exacto a reportar.</p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row">
                <Button onClick={() => downloadQr(classroom)} className="flex-1 rounded-xl bg-warm-600 hover:bg-warm-500">
                  <Download className="mr-2 h-4 w-4" /> Descargar
                </Button>
                <Button variant="outline" onClick={() => window.print()} className="rounded-xl border-border bg-raised text-stone-800 hover:bg-raised">
                  <Printer className="mr-2 h-4 w-4" /> Imprimir
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </section>

      {!classrooms.length && (
        <Card className="rounded-xl border-dashed border-border bg-card text-stone-500">
          <CardContent className="flex flex-col items-center justify-center gap-4 py-16 text-center">
            <QrCode className="h-10 w-10 text-stone-400" />
            <div>
              <p className="text-lg font-medium text-stone-700">Sin espacios cargados todavía</p>
              <p className="mt-2 text-sm text-stone-500">Cuando existan aulas registradas, aquí se generarán sus QR automáticamente.</p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
    </RoleGuard>
  )
}
