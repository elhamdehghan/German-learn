import type { SVGProps } from "react"

function LineIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    />
  )
}

/** From Digche (football-trophy). */
export function TrophyIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <LineIcon {...props}>
      <path d="M18.1996 3.2998H20.8996C21.4996 3.2998 21.9996 3.7998 21.8996 4.3998L21.6996 6.5998C21.3996 9.2998 17.5996 9.9998 16.0996 10.4998" />
      <path d="M7.89972 10.4998C6.39972 9.8998 2.59972 9.1998 2.29972 6.5998L2.09972 4.3998C1.99972 3.7998 2.49972 3.2998 3.09972 3.2998H5.79972" />
      <path d="M11.1996 16.9C11.1996 15.9 10.9996 14.4 10.4996 13.5C10.0996 12.6 9.3996 11.8 8.5996 11.2C8.3996 11 7.9996 10.7 7.9996 10.7C6.9996 9.6 6.3996 8.2 6.3996 6.7V2H17.6996V6.5C17.6996 7.3 17.4996 8.1 17.1996 8.8C16.8996 9.5 16.5996 9.9 16.2996 10.3C15.5996 11.1 14.8996 11.9 14.3996 12.9C13.8996 13.9 13.1996 15.9 13.1996 16.9H11.1996Z" />
      <path d="M14.4994 16.9004H9.89941C9.29941 16.9004 8.89941 17.3004 8.89941 17.9004V19.4004H15.4994V17.9004C15.4994 17.3004 15.0994 16.9004 14.4994 16.9004Z" />
      <path d="M18.7996 19.4004H5.59961C4.99961 19.4004 4.59961 19.8004 4.59961 20.4004V20.9004C4.59961 21.5004 4.99961 21.9004 5.59961 21.9004H18.7996C19.3996 21.9004 19.7996 21.5004 19.7996 20.9004V20.4004C19.7996 19.8004 19.3996 19.4004 18.7996 19.4004Z" />
    </LineIcon>
  )
}

/** Digche's ai-book without the "I": a dictionary with a letter A, instead of an AI book. */
export function WordsIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <LineIcon {...props}>
      <path d="M20.5 16.9286V10C20.5 6.22876 20.5 4.34315 19.3284 3.17157C18.1569 2 16.2712 2 12.5 2H11.5C7.72876 2 5.84315 2 4.67157 3.17157C3.5 4.34315 3.5 6.22876 3.5 10V19.5" />
      <path d="M20.5 17H6C4.61929 17 3.5 18.1193 3.5 19.5C3.5 20.8807 4.61929 22 6 22H20.5" />
      <path d="M20.5 22C19.1193 22 18 20.8807 18 19.5C18 18.1193 19.1193 17 20.5 17" />
      <path d="M12.3077 12L10.847 7.47891C10.7552 7.19466 10.4734 7 10.1538 7C9.83425 7 9.55249 7.19466 9.46066 7.47891L8 12M8.53846 10.5H11.7692" transform="translate(1.85 0)" />
    </LineIcon>
  )
}

/** Drawn for this app: Digche has no loudspeaker (searched in Persian and English). */
export function SpeakerIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <LineIcon {...props}>
      <path d="M11.5 5.2 7.6 8.5H5a1.5 1.5 0 0 0-1.5 1.5v4A1.5 1.5 0 0 0 5 15.5h2.6l3.9 3.3a.6.6 0 0 0 1-.5V5.7a.6.6 0 0 0-1-.5Z" />
      <path d="M16 9.2a4 4 0 0 1 0 5.6" />
      <path d="M18.6 6.6a7.6 7.6 0 0 1 0 10.8" />
    </LineIcon>
  )
}
