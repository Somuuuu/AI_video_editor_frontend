"use client"

import { Separator } from "@/components/ui/separator"

import type React from "react"

import { useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { Video, Music, Type, ZoomIn, ZoomOut } from "lucide-react"

interface VideoClip {
  id: string
  file: File
  url: string
  startTime: number
  endTime: number
  duration: number
  speed: number
  volume: number
}

interface AudioClip {
  id: string
  file: File
  url: string
  volume: number
}

interface TextOverlay {
  id: string
  text: string
  x: number
  y: number
  fontSize: number
  color: string
  startTime: number
  endTime: number
}

interface TimelineProps {
  currentTime: number
  duration: number
  onTimeChange: (time: number) => void
  videoClips: VideoClip[]
  audioClips: AudioClip[]
  textOverlays?: TextOverlay[]
  selectedClipId: string | null
  onSelectClip: (id: string) => void
}

export default function Timeline({
  currentTime,
  duration,
  onTimeChange,
  videoClips,
  audioClips,
  textOverlays = [],
  selectedClipId,
  onSelectClip,
}: TimelineProps) {
  const timelineRef = useRef<HTMLDivElement>(null)
  const [zoom, setZoom] = useState(1)
  const [isDraggingPlayhead, setIsDraggingPlayhead] = useState(false)
  const [draggedClip, setDraggedClip] = useState<{ id: string; type: "video" | "audio" | "text" } | null>(null)

  const pixelsPerSecond = 50 * zoom
  const timelineWidth = Math.max(duration * pixelsPerSecond, 1000)

  const handleTimelineClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!timelineRef.current || duration === 0 || draggedClip) return

    const rect = timelineRef.current.getBoundingClientRect()
    const x = e.clientX - rect.left + timelineRef.current.scrollLeft
    const newTime = (x / timelineWidth) * duration

    onTimeChange(Math.max(0, Math.min(duration, newTime)))
  }

  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.target === timelineRef.current || (e.target as HTMLElement).classList.contains("timeline-track")) {
      setIsDraggingPlayhead(true)
      handleTimelineClick(e)
    }
  }

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isDraggingPlayhead || !timelineRef.current || duration === 0) return
    handleTimelineClick(e)
  }

  const handleMouseUp = () => {
    setIsDraggingPlayhead(false)
    setDraggedClip(null)
  }

  const formatTimeLabel = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = Math.floor(seconds % 60)
    return `${mins}:${secs.toString().padStart(2, "0")}`
  }

  const timeMarkers = []
  const markerInterval = zoom < 0.5 ? 10 : zoom < 1 ? 5 : zoom < 2 ? 2 : 1
  for (let i = 0; i <= duration; i += markerInterval) {
    timeMarkers.push(i)
  }

  return (
    <div className="flex h-full flex-col bg-[var(--timeline-bg)]">
      <div className="flex items-center justify-between border-b border-primary/30 bg-card px-3 py-2 neon-border">
        <div className="flex items-center gap-3">
          <span className="text-sm font-semibold text-primary neon-text">Timeline</span>
          <Separator orientation="vertical" className="h-4 bg-primary/30" />
          <span className="text-xs text-muted-foreground font-mono">
            {formatTimeLabel(currentTime)} / {formatTimeLabel(duration)}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            className="h-7 w-7 p-0 hover:bg-primary/10"
            onClick={() => setZoom(Math.max(0.25, zoom - 0.25))}
            title="Zoom Out"
          >
            <ZoomOut className="h-4 w-4 text-primary" />
          </Button>
          <span className="text-xs text-muted-foreground min-w-12 text-center">{Math.round(zoom * 100)}%</span>
          <Button
            variant="ghost"
            size="sm"
            className="h-7 w-7 p-0 hover:bg-primary/10"
            onClick={() => setZoom(Math.min(4, zoom + 0.25))}
            title="Zoom In"
          >
            <ZoomIn className="h-4 w-4 text-primary" />
          </Button>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Track labels */}
        <div className="w-28 border-r border-primary/30 bg-card flex-shrink-0">
          <div className="h-8 border-b border-primary/30" /> {/* Ruler space */}
          <div className="flex h-16 items-center gap-2 border-b border-primary/30 px-3 bg-primary/5">
            <Video className="h-4 w-4 text-primary neon-glow" />
            <span className="text-sm font-medium text-primary">Video</span>
          </div>
          <div className="flex h-16 items-center gap-2 border-b border-primary/30 px-3 bg-accent/5">
            <Music className="h-4 w-4 text-accent neon-glow-cyan" />
            <span className="text-sm font-medium text-accent">Audio</span>
          </div>
          <div className="flex h-16 items-center gap-2 border-b border-primary/30 px-3">
            <Type className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-medium text-foreground">Text</span>
          </div>
        </div>

        {/* Timeline tracks */}
        <div
          ref={timelineRef}
          className="relative flex-1 overflow-x-auto overflow-y-hidden"
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
        >
          <div style={{ width: `${timelineWidth}px`, minWidth: "100%" }}>
            <div className="sticky top-0 z-20 h-8 border-b border-primary/30 bg-[var(--timeline-track)] flex items-end">
              {timeMarkers.map((time) => (
                <div
                  key={time}
                  className="absolute flex flex-col items-start"
                  style={{ left: `${(time / duration) * timelineWidth}px` }}
                >
                  <div className="h-2 w-px bg-primary/50" />
                  <span className="text-[10px] text-primary ml-1">{formatTimeLabel(time)}</span>
                </div>
              ))}
            </div>

            <div className="timeline-track relative h-16 border-b border-primary/30 bg-[var(--timeline-bg)]">
              {videoClips.map((clip) => {
                const left = (clip.startTime / duration) * timelineWidth
                const width = ((clip.endTime - clip.startTime) / duration) * timelineWidth
                return (
                  <div
                    key={clip.id}
                    className={`timeline-clip absolute top-2 h-12 rounded border-2 bg-primary/20 backdrop-blur-sm px-3 py-2 ${
                      selectedClipId === clip.id
                        ? "border-primary neon-border ring-2 ring-primary/50"
                        : "border-primary/40"
                    }`}
                    style={{ left: `${left}px`, width: `${width}px` }}
                    onClick={(e) => {
                      e.stopPropagation()
                      onSelectClip(clip.id)
                    }}
                  >
                    <p className="truncate text-xs font-medium text-foreground">{clip.file.name}</p>
                    <div className="mt-1 h-1 rounded-full bg-primary/30">
                      <div className="h-full rounded-full bg-primary neon-glow" style={{ width: "60%" }} />
                    </div>
                  </div>
                )
              })}
            </div>

            <div className="timeline-track relative h-16 border-b border-primary/30 bg-[var(--timeline-bg)]">
              {audioClips.map((audio, index) => {
                const left = 0
                const width = Math.min(timelineWidth * 0.3, 300)
                return (
                  <div
                    key={audio.id}
                    className="timeline-clip absolute top-2 h-12 rounded border-2 border-accent/40 bg-accent/20 backdrop-blur-sm px-3 py-2 neon-border-cyan"
                    style={{ left: `${left + index * 10}px`, width: `${width}px` }}
                  >
                    <p className="truncate text-xs font-medium text-foreground">{audio.file.name}</p>
                    <div className="mt-1 flex gap-0.5">
                      {Array.from({ length: 20 }).map((_, i) => (
                        <div
                          key={i}
                          className="flex-1 bg-accent/50 rounded-sm"
                          style={{ height: `${Math.random() * 100}%` }}
                        />
                      ))}
                    </div>
                  </div>
                )
              })}
            </div>

            <div className="timeline-track relative h-16 border-b border-primary/30 bg-[var(--timeline-bg)]">
              {textOverlays.map((text) => {
                const left = (text.startTime / duration) * timelineWidth
                const width = ((text.endTime - text.startTime) / duration) * timelineWidth
                return (
                  <div
                    key={text.id}
                    className="timeline-clip absolute top-2 h-12 rounded border-2 border-muted-foreground/40 bg-muted/20 backdrop-blur-sm px-3 py-2"
                    style={{ left: `${left}px`, width: `${width}px` }}
                  >
                    <p className="truncate text-xs font-medium text-foreground">{text.text}</p>
                  </div>
                )
              })}
            </div>

            <div
              className="timeline-playhead absolute top-0 h-full w-0.5 bg-primary neon-glow"
              style={{ left: duration > 0 ? `${(currentTime / duration) * timelineWidth}px` : "0px" }}
            >
              <div className="absolute -left-2 top-0 h-4 w-4 rounded-full bg-primary border-2 border-background neon-glow" />
              <div className="absolute top-8 bottom-0 left-0 w-full bg-primary/20" />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
