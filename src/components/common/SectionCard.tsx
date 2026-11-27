import { Box, Heading, HStack, Icon, Stack, Text } from "@chakra-ui/react"
import * as React from "react"

interface SectionCardProps {
  icon: React.ReactNode
  title: string
  subtitle?: string
  action?: React.ReactNode
  children: React.ReactNode
}

export function SectionCard({
  icon,
  title,
  subtitle,
  action,
  children,
}: SectionCardProps) {
  return (
    <Box
      bg="white"
      borderRadius="2xl"
      borderWidth="1px"
      borderColor="gray.200"
      overflow="hidden"
      shadow="sm"
    >
      <HStack
        gap="3"
        px={{ base: "4", md: "6" }}
        py="4"
        bg="gray.50"
        borderBottomWidth="1px"
        borderColor="gray.200"
        justify="space-between"
        flexWrap="wrap"
      >
        <HStack gap="3">
          <Box
            w="10"
            h="10"
            bg="blue.100"
            borderRadius="xl"
            display="flex"
            alignItems="center"
            justifyContent="center"
            flexShrink={0}
          >
            <Icon fontSize="lg" color="blue.600">
              {icon}
            </Icon>
          </Box>
          <Stack gap="0">
            <Heading fontSize="md" fontWeight="bold" color="gray.800">
              {title}
            </Heading>
            {subtitle && (
              <Text fontSize="xs" color="gray.500">
                {subtitle}
              </Text>
            )}
          </Stack>
        </HStack>
        {action}
      </HStack>
      <Box p={{ base: "4", md: "6" }}>{children}</Box>
    </Box>
  )
}
