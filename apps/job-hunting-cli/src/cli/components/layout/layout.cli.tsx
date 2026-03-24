import { Box, Text, useApp, useInput } from 'ink'
import { useMemo, useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router'
import { menuItems } from '../../../main'



export type CliFocusAreaT = 'menu' | 'content'

export type CliLayoutContextT = {
  focusArea: CliFocusAreaT
  setFocusArea: (area: CliFocusAreaT) => void
}

export const LayoutCli = () => {

  const { exit } = useApp()
  const navigate = useNavigate()
  const location = useLocation()
  // const headerTitle = menuItems.find((m) => m.path === location.pathname)?.title ?? ''
  const currIndex = menuItems.findIndex((m) => m.path === location.pathname)
  const headerTitle = menuItems[currIndex]?.title
  const [focusArea, setFocusArea] = useState<CliFocusAreaT>('menu')


  // Global exit shortcut should always work.
  useInput((input, key) => {
    if ((key.ctrl && input === 'c') || input === 'q') {
      exit()
    }
  })

  // Menu-only navigation.
  useInput((input, key) => {
    if (key.upArrow) {
      const prev = (currIndex - 1 + menuItems.length) % menuItems.length
      navigate(menuItems[prev]!.path)
    }
    else if (key.downArrow) {
      const next = (currIndex + 1) % menuItems.length
      navigate(menuItems[next]!.path)
    }
    else if (key.rightArrow) setFocusArea('content')
  }, {
    isActive: focusArea === 'menu',
  })

  // Content-only navigation.
  useInput((input, key) => {
    if (key.leftArrow) setFocusArea('menu')
  }, {
    isActive: focusArea === 'content',
  })

  const outletContext = useMemo(() => ({ focusArea, setFocusArea }), [focusArea])
  

  return (
    
    <Box flexDirection="row" borderStyle="round" minHeight={15} width={110}>

      {/* Left menu */}
      <Box
        flexDirection="column"
        backgroundColor="blackBright"
        paddingY={1}
        paddingX={2}
        justifyContent="space-between"
        minWidth={20}
      >
        <Box flexDirection="column" paddingTop={1}>
          {menuItems.map((item) => (
            <Text
              key={item.path}
              color={location.pathname === item.path ? 'green' : 'gray'}
            >
              {location.pathname === item.path ? `● ${item.label}` : `  ${item.label}`}
            </Text>
          ))}
        </Box>
        <Box flexDirection="column">
          <Text>
            {focusArea === 'menu' ? 'navigate ↑/↓' : 'navigate ←'}
          </Text>
          <Text>
            '[q] quit'
          </Text>
        </Box>
      </Box>

      {/* Page content */}
      <Box flexDirection="column" flexGrow={1} alignItems="stretch" minWidth={0}>
        <Box flexDirection="column" backgroundColor="gray" minWidth="100%" alignItems="center">
          <Text color="black" bold>{headerTitle}</Text>
        </Box>
        <Box flexGrow={1} justifyContent="center" alignItems="flex-start" marginY={1}>
          <Outlet context={outletContext} />
        </Box>
      </Box>

    </Box>

  )
}
