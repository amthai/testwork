import type { InterviewerPortrait } from "@/lib/interviewers"

export function VoicePortrait({ portrait }: { portrait: InterviewerPortrait }) {
  return <img className="team-portrait-image" data-portrait={portrait} src={`${import.meta.env.BASE_URL}landing/${portrait}.webp`}
    alt="" width={768} height={768} draggable={false} />
}
