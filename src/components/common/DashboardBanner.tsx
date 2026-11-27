import { Box, Flex, Heading, HStack, Stack, Text } from "@chakra-ui/react"

interface DashboardBannerProps {
  title?: string
  subtitle?: string
  actions?: React.ReactNode
}

export function DashboardBanner({
  title = "Dashboard",
  subtitle,
  actions,
}: DashboardBannerProps) {
  return (
    <Box
      bg="linear-gradient(135deg, #0b3b75 0%, #0d6efd 65%, #0a85c7 100%)"
      rounded="2xl"
      px={{ base: "5", md: "7" }}
      py={{ base: "5", md: "6" }}
      color="white"
      shadow="sm"
      pos="relative"
      overflow="hidden"
    >
      {/* Decorative Blur Background Circles */}
      <Box
        pos="absolute"
        top="-16"
        right="-16"
        w="56"
        h="56"
        rounded="full"
        bg="whiteAlpha.100"
        filter="blur(32px)"
        pointerEvents="none"
      />
      <Box
        pos="absolute"
        bottom="-16"
        left="30%"
        w="44"
        h="44"
        rounded="full"
        bg="blue.300"
        opacity="0.12"
        filter="blur(28px)"
        pointerEvents="none"
      />

      <Flex
        justify="space-between"
        align={{ base: "flex-start", sm: "center" }}
        flexDir={{ base: "column", sm: "row" }}
        gap="4"
        pos="relative"
        zIndex="1"
      >
        <Stack gap="1">
          <HStack gap="2" fontSize="xs" color="blue.100" fontWeight="medium">
            <Text>Beranda</Text>
            <Text opacity={0.6}>&gt;</Text>
            <Text color="white" fontWeight="semibold">
              Dashboard
            </Text>
          </HStack>

          <Heading fontSize={{ base: "xl", md: "2xl" }} fontWeight="bold" letterSpacing="tight">
            {title}
          </Heading>

          {subtitle && (
            <Text fontSize="xs" color="blue.100" opacity={0.9} lineClamp={1}>
              {subtitle}
            </Text>
          )}
        </Stack>

        {actions && (
          <HStack gap="2.5" flexWrap="wrap" alignSelf={{ base: "stretch", sm: "auto" }}>
            {actions}
          </HStack>
        )}
      </Flex>
    </Box>
  )
}
