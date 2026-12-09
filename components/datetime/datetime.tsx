const formatOptions = {
  'MMM DD, YYYY': { month: 'short', day: '2-digit', year: 'numeric' },
  'MMM DD': { month: 'short', day: '2-digit' },
} satisfies Record<string, Intl.DateTimeFormatOptions>

type DateTimeProps = {
  dateString: string
  dateFormat?: keyof typeof formatOptions
  className?: string
}

export function DateTime({
  dateString,
  dateFormat = 'MMM DD, YYYY',
  className,
}: DateTimeProps) {
  if (!dateString) return null

  const date = new Date(dateString)
  if (isNaN(date.getTime())) return null

  const formattedDate = new Intl.DateTimeFormat(
    'en-US',
    formatOptions[dateFormat],
  ).format(date)

  return (
    <time dateTime={dateString} className={className}>
      {formattedDate}
    </time>
  )
}
