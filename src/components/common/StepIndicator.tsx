import { Box, HStack, Icon, Text } from "@chakra-ui/react"
import * as React from "react"
import { LuCircleCheck } from "react-icons/lu"

export interface StepItem {
  title: string
}

interface StepIndicatorProps {
  steps: readonly StepItem[]
  current: number
}

export function StepIndicator({ steps, current }: StepIndicatorProps) {
  return (
    <HStack gap="2" w="full" flexWrap={{ base: "wrap", sm: "nowrap" }}>
      {steps.map((stepItem, i) => (
        <React.Fragment key={stepItem.title}>
          <HStack gap="2" flexShrink={0}>
            <Box
              w="9"
              h="9"
              borderRadius="full"
              display="flex"
              alignItems="center"
              justifyContent="center"
              bg={i < current ? "green.500" : i === current ? "blue.600" : "gray.200"}
              color={i <= current ? "white" : "gray.500"}
              transition="all 0.25s"
            >
              {i < current ? (
                <Icon fontSize="sm">
                  <LuCircleCheck />
                </Icon>
              ) : (
                <Text fontSize="xs" fontWeight="bold">
                  {i + 1}
                </Text>
              )}
            </Box>
            <Text
              fontSize="xs"
              fontWeight={i === current ? "bold" : "medium"}
              color={i <= current ? "gray.800" : "gray.400"}
              display={{ base: "none", md: "block" }}
            >
              {stepItem.title}
            </Text>
          </HStack>
          {i < steps.length - 1 && (
            <Box
              h="2px"
              flex="1"
              minW={{ base: "12px", sm: "20px" }}
              bg={i < current ? "green.500" : "gray.200"}
              borderRadius="full"
              transition="all 0.25s"
            />
          )}
        </React.Fragment>
      ))}
    </HStack>
  )
}
