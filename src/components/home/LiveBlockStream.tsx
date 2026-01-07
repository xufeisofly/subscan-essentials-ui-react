import React, { useState, useEffect, useRef } from 'react'
import { useWebSocket, WebSocketMessage } from '@/hooks/useWebSocket'
import { env } from 'next-runtime-env'
import { Link } from '../link'
import { getThemeColor, timeAgo } from '@/utils/text'

interface LiveBlockStreamProps {
  maxItems?: number
}

const LiveBlockStream: React.FC<LiveBlockStreamProps> = ({ maxItems = 10 }) => {
  const wsUrl = env('NEXT_PUBLIC_WS_URL') || 'ws://127.0.0.1:8090/ws'
  const { isConnected, messages, error, reconnect } = useWebSocket({
    url: wsUrl,
  })

  const containerRef = useRef<HTMLDivElement>(null)
  const [isPaused, setIsPaused] = useState(false)
  const [pausedMessages, setPausedMessages] = useState<WebSocketMessage[]>([])
  const pendingCount = messages.length - pausedMessages.length

  // Track scroll position to pause updates when component is above viewport
  useEffect(() => {
    const handleScroll = () => {
      if (!containerRef.current) return
      const rect = containerRef.current.getBoundingClientRect()
      // Pause when the top of the component is above the viewport top
      const shouldPause = rect.top < 0
      
      if (shouldPause && !isPaused) {
        setIsPaused(true)
        setPausedMessages(messages)
      } else if (!shouldPause && isPaused) {
        setIsPaused(false)
      }
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [isPaused, messages])

  // Update paused messages when unpaused
  useEffect(() => {
    if (!isPaused) {
      setPausedMessages(messages)
    }
  }, [isPaused, messages])

  const displayMessages = (() => {
    const source = isPaused ? pausedMessages : messages
    return source.slice(0, maxItems)
  })()

  const handleResume = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
    setTimeout(() => {
      setIsPaused(false)
    }, 300)
  }

  return (
    <div ref={containerRef} className="bg-secondary/10 rounded-lg p-3 sm:p-5 mb-4">
      <div className="flex items-center justify-between mb-2 sm:mb-4">
        <h2 className="text-base sm:text-lg font-semibold flex items-center gap-2">
          Live Block Stream
          <span
            className={`inline-block w-2 h-2 rounded-full ${
              isConnected ? 'bg-green-500 animate-pulse' : 'bg-red-500'
            }`}
            title={isConnected ? 'Connected' : 'Disconnected'}
          />
          {isPaused && pendingCount > 0 && (
            <button
              onClick={handleResume}
              className="ml-2 text-xs bg-secondary/20 hover:bg-secondary/30 px-2 py-1 rounded-full"
            >
              {pendingCount} new blocks - click to resume
            </button>
          )}
        </h2>
        {error && (
          <button
            onClick={reconnect}
            className="text-xs sm:text-sm text-blue-500 hover:text-blue-700 underline"
          >
            Reconnect
          </button>
        )}
      </div>

      {error && (
        <div className="text-xs sm:text-sm text-red-500 mb-2">{error}</div>
      )}

      <div className="space-y-2">
        {displayMessages.length === 0 ? (
          <div className="text-center text-gray-500 py-4 text-sm">
            {isConnected ? 'Waiting for new blocks...' : 'Connecting...'}
          </div>
        ) : (
          displayMessages.map((msg) => (
            <LiveBlockItem key={msg.block_num} message={msg} />
          ))
        )}
      </div>
    </div>
  )
}

interface LiveBlockItemProps {
  message: WebSocketMessage
}

const LiveBlockItem: React.FC<LiveBlockItemProps> = ({ message }) => {
  const linkHref = `/sub/block/${message.block_num}`

  return (
    <div className="bg-white p-3 sm:p-4 rounded-lg hover:shadow-md">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center justify-center w-6 h-6 bg-secondary/20 rounded-full">
            <svg
              className="w-3 h-3 text-secondary"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
              />
            </svg>
          </span>
          <div>
            <div className="flex items-center">
              <span className="font-medium text-sm sm:text-base">Block# </span>
              <Link
                color={getThemeColor(true)}
                size="md"
                href={linkHref}
                className="ml-1 font-semibold text-sm sm:text-base"
              >
                {message.block_num}
              </Link>
            </div>
            <div className="text-xs text-gray-500">
              Network: <span className="font-medium">{message.network}</span>
            </div>
          </div>
        </div>
        <div className="text-xs sm:text-sm text-gray-500 mt-1 sm:mt-0">
          {timeAgo(message.ts)}
        </div>
      </div>
    </div>
  )
}

export default LiveBlockStream
