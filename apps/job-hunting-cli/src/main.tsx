import { render } from 'ink'
import type { JSX } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { IndexCli } from './cli/index.cli'
import { JobPostingExtractCli } from './modules/jobPostingExtract/jobPostingExtract.cli'
import { LayoutCli } from './cli/components/layout/layout.cli'
import { VideoToTextCli } from './modules/videoToText/videoToText.cli'



type MenuT = { label: string, path: string, element: JSX.Element, title: string }


export const menuItems: MenuT[] = [
  {
    label: 'Home',
    path: '/',
    element: <IndexCli />,
    title: 'Home',
  },
  {
    label: 'Job_Extraction',
    path: '/extract',
    element: <JobPostingExtractCli />,
    title: 'Extract Job Posting',
  },
  {
    label: 'video_to_text',
    path: '/video_text',
    element: <VideoToTextCli />,
    title: 'Video to Text',
  },
]


function MainCli() {
  return (

    <MemoryRouter>
      <Routes>
        <Route element={<LayoutCli />}>
          {menuItems.map((item) => (
            <Route key={item.path} path={item.path} element={item.element} />
          ))}
        </Route>
      </Routes>
    </MemoryRouter>
    
  )
}

render(<MainCli />)
