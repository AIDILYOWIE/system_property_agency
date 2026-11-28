import { memo, useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Image as ImageIcon, X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface PropertyGalleryProps {
    images: string[];
    title: string;
}

const MAX_VISIBLE_EXTRA_THUMBNAILS = 4;

/**
 * Property media gallery displaying the main cover photo on top
 * with additional gallery thumbnails arranged cleanly underneath,
 * plus an accessible fullscreen lightbox modal.
 */
export const PropertyGallery = memo(function PropertyGallery({
    images,
    title,
}: PropertyGalleryProps) {
    const [galleryOpen, setGalleryOpen] = useState(false);
    const [currentImageIndex, setCurrentImageIndex] = useState(0);

    const totalImages = images.length;
    const mainImage = images[0];
    const extraImages = images.slice(1);
    const visibleExtraImages = extraImages.slice(0, MAX_VISIBLE_EXTRA_THUMBNAILS);
    const hiddenExtraCount = Math.max(
        0,
        extraImages.length - (MAX_VISIBLE_EXTRA_THUMBNAILS - 1)
    );
    const hasOverflow = extraImages.length > MAX_VISIBLE_EXTRA_THUMBNAILS;

    const openGallery = useCallback(
        (index: number) => {
            if (totalImages === 0) return;
            setCurrentImageIndex(index);
            setGalleryOpen(true);
        },
        [totalImages]
    );

    const closeGallery = useCallback(() => {
        setGalleryOpen(false);
    }, []);

    const nextImage = useCallback(
        (e?: React.MouseEvent) => {
            e?.stopPropagation();
            if (totalImages <= 1) return;
            setCurrentImageIndex((prev) => (prev + 1) % totalImages);
        },
        [totalImages]
    );

    const prevImage = useCallback(
        (e?: React.MouseEvent) => {
            e?.stopPropagation();
            if (totalImages <= 1) return;
            setCurrentImageIndex((prev) => (prev - 1 + totalImages) % totalImages);
        },
        [totalImages]
    );

    useEffect(() => {
        if (!galleryOpen) return;

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") closeGallery();
            if (e.key === "ArrowRight") nextImage();
            if (e.key === "ArrowLeft") prevImage();
        };

        document.addEventListener("keydown", handleKeyDown);
        return () => {
            document.body.style.overflow = previousOverflow;
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, [galleryOpen, closeGallery, nextImage, prevImage]);

    return (
        <>
            <div className="bg-white rounded-2xl p-3 sm:p-4 shadow-card border border-border-base">
                {totalImages > 0 ? (
                    <div className="flex flex-col gap-2">
                        {/* Main Photo */}
                        <button
                            type="button"
                            onClick={() => openGallery(0)}
                            aria-label={`Lihat foto utama ${title} (1 dari ${totalImages})`}
                            className="w-full h-56 sm:h-80 lg:h-[360px] rounded-xl overflow-hidden border border-border-base bg-canvas relative group cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                        >
                            <img
                                src={mainImage}
                                alt={`${title} - Main photo`}
                                loading="eager"
                                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                            />
                            <div
                                className="absolute inset-0 bg-black/5 group-hover:bg-transparent transition-colors"
                                aria-hidden="true"
                            />
                            {totalImages > 1 && (
                                <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded-full bg-black/65 text-white text-xs font-medium font-mono tabular-nums">
                                    1 / {totalImages}
                                </span>
                            )}
                        </button>

                        {/* Additional Photos Below Main Photo */}
                        {visibleExtraImages.length > 0 && (
                            <div className="grid grid-cols-4 gap-2">
                                {visibleExtraImages.map((src, idx) => {
                                    const imageIndex = idx + 1;
                                    const isOverflowTile =
                                        hasOverflow &&
                                        idx === MAX_VISIBLE_EXTRA_THUMBNAILS - 1;

                                    return (
                                        <button
                                            key={`${src}-${imageIndex}`}
                                            type="button"
                                            onClick={() => openGallery(imageIndex)}
                                            aria-label={
                                                isOverflowTile
                                                    ? `Lihat ${hiddenExtraCount} foto lainnya`
                                                    : `Lihat foto tambahan ${imageIndex} dari ${totalImages}`
                                            }
                                            className="w-full h-16 sm:h-24 rounded-lg overflow-hidden border border-border-base bg-canvas relative group cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                                        >
                                            <img
                                                src={src}
                                                alt={`${title} - Photo ${imageIndex + 1}`}
                                                loading="lazy"
                                                decoding="async"
                                                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                                            />
                                            {isOverflowTile && (
                                                <div className="absolute inset-0 bg-black/55 flex items-center justify-center text-white font-semibold text-sm font-mono tabular-nums group-hover:bg-black/65 transition-colors">
                                                    +{hiddenExtraCount}
                                                </div>
                                            )}
                                        </button>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                ) : (
                    <div className="flex flex-col justify-center items-center h-56 sm:h-80 rounded-xl border border-dashed border-border-base bg-canvas text-text-muted">
                        <ImageIcon
                            size={32}
                            strokeWidth={1.5}
                            className="mb-2 text-gray-300"
                            aria-hidden="true"
                        />
                        <span className="text-xs font-bold tracking-widest text-text-muted uppercase">
                            No Image
                        </span>
                    </div>
                )}
            </div>

            {/* Lightbox Modal */}
            {galleryOpen && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label={`Galeri foto ${title}`}
                    className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center animate-in fade-in duration-150"
                >
                    <button
                        type="button"
                        onClick={closeGallery}
                        aria-label="Tutup galeri"
                        className="absolute top-4 right-4 sm:top-6 sm:right-6 text-white/75 hover:text-white transition-colors bg-white/10 hover:bg-white/20 p-2 rounded-full z-10 cursor-pointer"
                    >
                        <X className="w-6 h-6" />
                    </button>

                    {totalImages > 1 && (
                        <>
                            <button
                                type="button"
                                onClick={prevImage}
                                aria-label="Foto sebelumnya"
                                className="absolute left-3 sm:left-6 lg:left-10 top-1/2 -translate-y-1/2 text-white/75 hover:text-white transition-colors bg-white/10 hover:bg-white/20 p-2.5 sm:p-3 lg:p-4 rounded-full z-10 cursor-pointer"
                            >
                                <ChevronLeft className="w-6 h-6 lg:w-8 lg:h-8" />
                            </button>

                            <button
                                type="button"
                                onClick={nextImage}
                                aria-label="Foto berikutnya"
                                className="absolute right-3 sm:right-6 lg:right-10 top-1/2 -translate-y-1/2 text-white/75 hover:text-white transition-colors bg-white/10 hover:bg-white/20 p-2.5 sm:p-3 lg:p-4 rounded-full z-10 cursor-pointer"
                            >
                                <ChevronRight className="w-6 h-6 lg:w-8 lg:h-8" />
                            </button>
                        </>
                    )}

                    <div
                        className="max-w-6xl w-full h-full p-4 lg:p-12 flex flex-col items-center justify-center relative"
                        onClick={closeGallery}
                    >
                        <div className="relative max-w-full max-h-[80vh] flex items-center justify-center">
                            {images.map((src, index) => (
                                <img
                                    key={`${src}-modal-${index}`}
                                    src={src}
                                    alt={`${title} - Gallery ${index + 1}`}
                                    className={cn(
                                        "max-w-full max-h-[80vh] object-contain rounded-xl transition-all duration-200 absolute",
                                        index === currentImageIndex
                                            ? "opacity-100 scale-100 relative"
                                            : "opacity-0 scale-95 pointer-events-none"
                                    )}
                                    onClick={(e) => e.stopPropagation()}
                                />
                            ))}
                        </div>
                        <div className="absolute bottom-6 sm:bottom-8 left-1/2 -translate-x-1/2 bg-black/70 px-4 py-2 rounded-full text-white/90 text-sm font-medium font-mono tabular-nums tracking-wider border border-white/10">
                            <span>
                                {currentImageIndex + 1} / {totalImages}
                            </span>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
});
