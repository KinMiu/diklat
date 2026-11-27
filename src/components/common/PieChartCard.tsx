import { Box, Flex, HStack, Text } from "@chakra-ui/react"
import { useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"

export interface PieSliceItem {
  key: string
  label: string
  shortLabel?: string
  value: number
  color: string
  to?: string // route drill-down saat slice atau angka diklik
}

export interface PieChartCardProps {
  title: string
  items: PieSliceItem[]
  emptyText?: string
  onSelectItem?: (item: PieSliceItem) => void
}

interface SvgArc {
  item: PieSliceItem
  path: string
  percent: number
  startAngle: number
  endAngle: number
}

function polarToCartesian(
  centerX: number,
  centerY: number,
  radius: number,
  angleInDegrees: number,
) {
  const angleInRadians = ((angleInDegrees - 90) * Math.PI) / 180.0
  return {
    x: centerX + radius * Math.cos(angleInRadians),
    y: centerY + radius * Math.sin(angleInRadians),
  }
}

function describeArc(
  x: number,
  y: number,
  radius: number,
  startAngle: number,
  endAngle: number,
) {
  const start = polarToCartesian(x, y, radius, endAngle)
  const end = polarToCartesian(x, y, radius, startAngle)
  const largeArcFlag = endAngle - startAngle <= 180 ? "0" : "1"

  return [
    "M",
    x,
    y,
    "L",
    start.x,
    start.y,
    "A",
    radius,
    radius,
    0,
    largeArcFlag,
    0,
    end.x,
    end.y,
    "Z",
  ].join(" ")
}

export function PieChartCard({
  title,
  items,
  emptyText = "Belum ada data",
  onSelectItem,
}: PieChartCardProps) {
  const navigate = useNavigate()
  const [hoveredKey, setHoveredKey] = useState<string | null>(null)

  const total = useMemo(() => {
    return items.reduce((sum, it) => sum + (it.value > 0 ? it.value : 0), 0)
  }, [items])

  const positiveItems = useMemo(() => {
    return items.filter((it) => it.value > 0)
  }, [items])

  const handleClickItem = (item: PieSliceItem) => {
    if (onSelectItem) {
      onSelectItem(item)
    } else if (item.to) {
      navigate(item.to)
    }
  }

  // Pre-calculate arcs for ≥ 2 slices
  const arcs: SvgArc[] = useMemo(() => {
    if (total <= 0 || positiveItems.length <= 1) return []

    let currentAngle = 0
    return positiveItems.map((item) => {
      const sliceAngle = (item.value / total) * 360
      const startAngle = currentAngle
      const endAngle = currentAngle + sliceAngle
      currentAngle += sliceAngle

      return {
        item,
        path: describeArc(110, 110, 94, startAngle, endAngle),
        percent: (item.value / total) * 100,
        startAngle,
        endAngle,
      }
    })
  }, [positiveItems, total])

  const activeHoverItem = useMemo(() => {
    if (!hoveredKey) return null
    return items.find((it) => it.key === hoveredKey) || null
  }, [hoveredKey, items])

  return (
    <Box
      bg="white"
      borderWidth="1px"
      borderColor="gray.200"
      rounded="xl"
      shadow="xs"
      p="5"
      display="flex"
      flexDir="column"
      h="full"
      pos="relative"
    >
      {/* Judul Kartu */}
      <Text
        fontSize="sm"
        fontWeight="semibold"
        color="gray.700"
        textAlign="center"
        mb="4"
        lineClamp={1}
      >
        {title}
      </Text>

      {/* Area SVG Chart */}
      <Box
        pos="relative"
        w="188px"
        h="188px"
        mx="auto"
        display="flex"
        alignItems="center"
        justifyContent="center"
      >
        <svg
          viewBox="0 0 220 220"
          width="100%"
          height="100%"
          style={{ overflow: "visible" }}
        >
          {total === 0 ? (
            // Kasus Total = 0: Lingkaran abu-abu netral
            <g>
              <circle
                cx="110"
                cy="110"
                r="94"
                fill="#edf2f7"
                stroke="#cbd5e1"
                strokeWidth="1.5"
                strokeDasharray="4 4"
              />
              <text
                x="110"
                y="115"
                textAnchor="middle"
                fontSize="11"
                fill="#94a3b8"
                fontWeight="500"
              >
                {emptyText}
              </text>
            </g>
          ) : positiveItems.length === 1 ? (
            // Kasus Hanya 1 Slice > 0 (100%): Lingkaran solid
            <g
              cursor={positiveItems[0].to || onSelectItem ? "pointer" : "default"}
              onClick={() => handleClickItem(positiveItems[0])}
              onMouseEnter={() => setHoveredKey(positiveItems[0].key)}
              onMouseLeave={() => setHoveredKey(null)}
            >
              <circle
                cx="110"
                cy="110"
                r="94"
                fill={positiveItems[0].color}
                stroke="#ffffff"
                strokeWidth="2"
                opacity={
                  hoveredKey && hoveredKey !== positiveItems[0].key ? 0.75 : 1
                }
                style={{
                  transition: "opacity 0.2s, transform 0.2s",
                  transformOrigin: "center",
                  transform:
                    hoveredKey === positiveItems[0].key ? "scale(1.02)" : "scale(1)",
                }}
              />
            </g>
          ) : (
            // Kasus ≥ 2 Slice > 0: Path per slice
            <g>
              {arcs.map((arc) => {
                const isHovered = hoveredKey === arc.item.key
                const isDimmed = hoveredKey !== null && !isHovered

                return (
                  <path
                    key={arc.item.key}
                    d={arc.path}
                    fill={arc.item.color}
                    stroke="#ffffff"
                    strokeWidth="2"
                    strokeLinejoin="round"
                    cursor={arc.item.to || onSelectItem ? "pointer" : "default"}
                    opacity={isDimmed ? 0.75 : 1}
                    style={{
                      transition: "opacity 0.2s, transform 0.2s",
                      transformOrigin: "110px 110px",
                      transform: isHovered ? "scale(1.03)" : "scale(1)",
                    }}
                    onClick={() => handleClickItem(arc.item)}
                    onMouseEnter={() => setHoveredKey(arc.item.key)}
                    onMouseLeave={() => setHoveredKey(null)}
                  />
                )
              })}
            </g>
          )}
        </svg>

        {/* Hover / Tooltip Floating Box di Tengah/Atas Chart */}
        {activeHoverItem && total > 0 && (
          <Box
            pos="absolute"
            bg="rgba(15, 23, 42, 0.88)"
            color="white"
            px="2.5"
            py="1.5"
            rounded="lg"
            fontSize="2xs"
            textAlign="center"
            pointerEvents="none"
            shadow="md"
            zIndex="2"
            maxW="140px"
          >
            <Text fontWeight="bold" lineClamp={1}>
              {activeHoverItem.label}
            </Text>
            <Text color="gray.200">
              {activeHoverItem.value.toLocaleString("id-ID")} (
              {((activeHoverItem.value / total) * 100).toFixed(1)}%)
            </Text>
          </Box>
        )}
      </Box>

      {/* Legend Titik Warna */}
      <Flex
        mt="4"
        mb="4"
        justify="center"
        align="center"
        flexWrap="wrap"
        gap="3"
      >
        {items.map((it) => (
          <HStack
            key={it.key}
            gap="1.5"
            cursor={it.to || onSelectItem ? "pointer" : "default"}
            opacity={hoveredKey && hoveredKey !== it.key ? 0.6 : 1}
            transition="opacity 0.15s"
            onMouseEnter={() => setHoveredKey(it.key)}
            onMouseLeave={() => setHoveredKey(null)}
            onClick={() => handleClickItem(it)}
          >
            <Box
              w="2"
              h="2"
              rounded="full"
              bg={it.color}
              flexShrink={0}
            />
            <Text fontSize="xs" color="gray.600">
              {it.shortLabel ?? it.label}
            </Text>
          </HStack>
        ))}
      </Flex>

      {/* Tabel Rincian di Bawah */}
      <Box mt="auto" pt="1">
        {items.map((it) => {
          const isHovered = hoveredKey === it.key
          const isInteractive = !!(it.to || onSelectItem)

          return (
            <Flex
              key={it.key}
              borderTopWidth="1px"
              borderColor="gray.100"
              py="2"
              px="1"
              justify="space-between"
              align="center"
              gap="2"
              bg={isHovered ? "gray.50" : "transparent"}
              rounded="md"
              transition="background-color 0.15s"
              onMouseEnter={() => setHoveredKey(it.key)}
              onMouseLeave={() => setHoveredKey(null)}
            >
              <Text fontSize="xs" color="gray.700" lineClamp={1}>
                {it.label}
              </Text>

              {isInteractive ? (
                <Text
                  as="button"
                  fontSize="xs"
                  fontWeight="semibold"
                  color="blue.600"
                  cursor="pointer"
                  _hover={{ textDecoration: "underline", color: "blue.800" }}
                  onClick={() => handleClickItem(it)}
                >
                  {it.value.toLocaleString("id-ID")}
                </Text>
              ) : (
                <Text fontSize="xs" fontWeight="semibold" color="blue.600">
                  {it.value.toLocaleString("id-ID")}
                </Text>
              )}
            </Flex>
          )
        })}
      </Box>
    </Box>
  )
}
