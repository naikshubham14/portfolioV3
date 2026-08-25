export function handleCommand(input, { resumeUrl, email, github, linkedin }) {
  const cmd = input.trim().toLowerCase()
  if (!cmd) return { type: 'noop' }
  if (cmd === 'clear') return { type: 'clear' }
  if (cmd === 'help') {
    return {
      type: 'local',
      output: [
        'ask me anything about Shubham — or:',
        '  help     this list',
        '  resume   open the PDF',
        '  contact  email / github / linkedin',
        '  clear    wipe the screen',
      ].join('\n'),
    }
  }
  if (cmd === 'resume') return { type: 'open', url: resumeUrl, output: 'opening resume…' }
  if (cmd === 'contact') {
    return { type: 'local', output: `email     ${email}\ngithub    ${github}\nlinkedin  ${linkedin}` }
  }
  return { type: 'chat' }
}
