import { Box, Text } from 'ink'
import Gradient from 'ink-gradient'
import BigText from 'ink-big-text'



export const IndexCli = () => {
  return (

    <Box flexDirection="column" paddingY={0} rowGap={0}>

      <Gradient name="vice">
        <BigText text="Job AI" />
      </Gradient>

      <Text color="cyanBright"> Automate all the job hunting with AI here. </Text>
    </Box>

  )
}

