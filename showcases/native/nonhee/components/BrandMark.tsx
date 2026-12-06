export function BrandMark({
  decorative = false,
  size = 56,
}: {
  decorative?: boolean
  size?: number
}) {
  return (
    <img
      className="brand-mark"
      src="/naverwebtoon/service-assets/nonhee/brand/pen-nib-logo-v4.png"
      width={size}
      height={size}
      alt={decorative ? '' : '논희 펜촉 로고'}
    />
  )
}
