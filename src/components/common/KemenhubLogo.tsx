import { Box, Image, type BoxProps } from "@chakra-ui/react"

export interface KemenhubLogoProps extends BoxProps {
  size?: number | string
  withContainer?: boolean
}

export function KemenhubLogo({
  size = "10",
  withContainer = false,
  ...props
}: KemenhubLogoProps) {
  const dimension = typeof size === "number" ? `${size}px` : size

  const img = (
    <Image
      src="/logo-kemenhub.webp"
      alt="Logo Kementerian Perhubungan"
      w={dimension}
      h={dimension}
      objectFit="contain"
      display="block"
      flexShrink={0}
    />
  )

  if (!withContainer) {
    return (
      <Box display="inline-flex" alignItems="center" justifyContent="center" flexShrink={0} {...props}>
        {img}
      </Box>
    )
  }

  return (
    <Box
      display="inline-flex"
      alignItems="center"
      justifyContent="center"
      bg="white"
      rounded="xl"
      p="1"
      shadow="xs"
      borderWidth="1px"
      borderColor="gray.200"
      flexShrink={0}
      {...props}
    >
      {img}
    </Box>
  )
}
