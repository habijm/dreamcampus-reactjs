import { useState, useRef } from 'react'
import { FileSpreadsheet, CheckCircle2, XCircle } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { cn } from '@/lib/utils'

export function PreviewTable({ items, type }) {
  const isCampus = type === 'campus'
  return (
    <div className="rounded-2xl border border-border overflow-auto max-h-72">
      <Table>
        <TableHeader className="sticky top-0 bg-card/95 backdrop-blur z-10">
          <TableRow className="bg-primary-softer/70 hover:bg-primary-softer/70">
            <TableHead className="w-12">#</TableHead>
            <TableHead>Nama</TableHead>
            {isCampus ? (
              <>
                <TableHead>Lokasi</TableHead>
                <TableHead>Provinsi</TableHead>
                <TableHead>Akreditasi</TableHead>
                <TableHead>Jenis</TableHead>
              </>
            ) : (
              <>
                <TableHead>Kampus</TableHead>
                <TableHead>Jenjang</TableHead>
                <TableHead>Akreditasi</TableHead>
              </>
            )}
            <TableHead>Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((item, i) => (
            <TableRow key={i} className={cn('even:bg-primary-softer/30', !item.valid && 'bg-red-500/10')}>
              <TableCell className="text-muted-foreground text-xs">{item.row}</TableCell>
              <TableCell className="font-medium text-sm text-foreground">{item.data.name}</TableCell>
              {isCampus ? (
                <>
                  <TableCell className="text-sm text-muted-foreground">{item.data.location}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{item.data.province}</TableCell>
                  <TableCell>
                    <Badge variant="info" className="text-xs">{item.data.accreditation}</Badge>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">{item.data.type}</TableCell>
                </>
              ) : (
                <>
                  <TableCell className="text-sm text-muted-foreground">{item.data.campus_name_raw}</TableCell>
                  <TableCell>
                    <Badge variant="secondary" className="text-xs">{item.data.degree}</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant="info" className="text-xs">{item.data.accreditation}</Badge>
                  </TableCell>
                </>
              )}
              <TableCell>
                {item.valid ? (
                  <span className="flex items-center gap-1 text-xs text-emerald-600 font-medium">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Valid
                  </span>
                ) : (
                  <span className="flex items-center gap-1 text-xs text-red-500 font-medium" title={item.errors.join(', ')}>
                    <XCircle className="w-3.5 h-3.5" /> {item.errors[0]}
                  </span>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}

export function DropZone({ onFile, accept }) {
  const [dragging, setDragging] = useState(false)
  const inputRef = useRef()

  function handleDrop(e) {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) onFile(file)
  }

  return (
    <div
      onDragOver={e => { e.preventDefault(); setDragging(true) }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      onClick={() => inputRef.current?.click()}
      className={cn(
        'border-2 border-dashed rounded-3xl p-8 sm:p-10 text-center cursor-pointer transition-all duration-200',
        dragging
          ? 'border-primary bg-primary-soft scale-[1.01]'
          : 'border-border bg-primary-softer/60 hover:border-primary/60 hover:bg-primary-soft/60'
      )}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={e => e.target.files[0] && onFile(e.target.files[0])}
      />
      <div className="w-14 h-14 bg-primary rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-soft">
        <FileSpreadsheet className="w-7 h-7 text-white" />
      </div>
      <p className="font-semibold text-foreground mb-1">Drag &amp; drop file di sini</p>
      <p className="text-sm text-muted-foreground mb-3">atau klik untuk pilih file</p>
      <Badge variant="secondary" className="text-xs">XLSX · CSV (Maks. 5 MB · 5.000 baris)</Badge>
    </div>
  )
}
