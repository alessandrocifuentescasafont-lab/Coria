"use client";

import { CSSProperties, ChangeEvent, FormEvent, PointerEvent as ReactPointerEvent, useEffect, useMemo, useRef, useState } from "react";
import { Award, BookOpen, Check, CircleUserRound, Edit2, Film, Fish, ImagePlus, Library, Lock, LogOut, MessageSquare, Music, Plus, Save, Search, Send, Settings2, ShieldCheck, Trash2, Upload, UserPlus, Users, Waves, X } from "lucide-react";
import SeaGlyph, { SeaGlyphName } from "@/components/ocean/SeaGlyph";
import { createClient as createSupabaseClient } from "@/lib/supabase/client";
import type { User } from "@supabase/supabase-js";

type Interest = { mediaType: string; genre: string };
type ImageFit = "cover" | "contain";
type MediaItem = { id: string; title: string; type: string; status: string; coralRating: number; review: string; privateNotes: string; coverImage?: string; coverFit?: ImageFit; coverX?: number; coverY?: number; groupId?: string; collectionGroupId?: string };
type MemberReview = { id: string; userId?: string; author: string; rating: number; review: string };
type CircleRequest = { membershipId: string; userId: string; name: string; handle: string };
type RatingGroup = { id: string; clientId?: string; ownerId?: string; membershipStatus?: string; mediaTitle: string; mediaType?: string; creator: string; creatorHandle?: string; isPrivate: boolean; members: string[]; memberIds?: string[]; pendingRequests: CircleRequest[]; reviews: MemberReview[]; coverImage?: string; coverFit?: ImageFit; coverX?: number; coverY?: number };
type Collection = { id: string; name: string; reviewIds: string[] };
type Friend = { id: string; requestId?: string; name: string; username: string; avatarImage?: string; status?: "friends" | "pending"; incoming?: boolean; relationship?: "none" | "sent" | "received" | "friends" };
type Post = { id: string; author: string; handle: string; text: string; imageUrl?: string; createdAt: string };
type CommunityActivity = { id: string; kind: "post" | "review"; userId: string; author: string; handle: string; avatarImage?: string; content: string; imageUrl?: string; mediaTitle?: string; mediaType?: string; rating?: number; coverImage?: string; createdAt: string };
type ConversationSummary = { id: string; peerId: string; peerName: string; peerHandle: string; peerAvatar?: string; lastMessage?: string; lastMessageAt?: string };
type ChatMessage = { id: string; conversation_id: string; author_id: string; body: string; created_at: string };
type PublicProfileData = { id: string; display_name: string; handle: string; bio: string; avatar_url?: string; show_rating_averages: boolean; show_lifetime_stats: boolean; review_count: number; circle_count: number; averages: Array<{ media_type: string; average: number; count: number }>; collections: Array<{ id: string; name: string; reviewIds?: string[] }>; reviews: Array<{ id: string; title: string; media_type: string; rating: number; review: string; cover_image?: string }>; posts: Array<{ id: string; body: string; image_url?: string; created_at: string }> };
type LifetimeStats = { reviewCount: number; circleCount: number };
type PaletteId = "ocean" | "pearl" | "midnight";
type Profile = { name: string; handle: string; bio: string; showRatingAverages: boolean; showLifetimeStats: boolean; avatarImage: string; avatarFit: ImageFit; avatarZoom: number; avatarX: number; avatarY: number; pet: SeaGlyphName; interests: Interest[]; palette: PaletteId };

const MEDIA_TYPES = ["Book", "Movie", "Series", "Music album", "Manga", "Video game", 'Concert', 'Article', 'Podcast'];
const PETS: { id: SeaGlyphName; label: string }[] = [{ id: "turtle", label: "Sea turtle" }, { id: "whale", label: "Whale" }, { id: "octopus", label: "Octopus" }, { id: "ray", label: "Stingray" }, { id: "jellyfish", label: "Jellyfish" }, { id: "dolphin", label: "Dolphin" }];
const RATING_WORDS = ["", "Minimal", "Passing", "Moderate", "Solid", "Impressive", "Exceptional", "Masterpiece"];
const PALETTES: Record<PaletteId, { name: string; abyss: string; deep: string; surface: string; surface2: string; line: string; mist: string; pearl: string; accent: string; accent2: string; gold: string }> = {
  ocean: { name: "Ocean", abyss: "#061522", deep: "#081b2b", surface: "#0e2a39", surface2: "#123447", line: "#21485b", mist: "#9db4be", pearl: "#f5f3ea", accent: "#65c7b5", accent2: "#21485b", gold: "#21485b" },
pearl: { 
    name: "Light Mode", 
    abyss: "#edf3f5", 
    deep: "#d6e2e6", 
    surface: "#ffffff", 
    surface2: "#e5eef0", 
    line: "#8fa8b0", 
    mist: "#38525c", 
    pearl: "#084c61", // Changed to oceanic blue for light mode readability
    accent: "#0c6b70", 
    accent2: "#084c61", 
    gold: "#edf3f5" 
  },  midnight: { name: "Dark Mode", abyss: "#050505", deep: "#0d0d0f", surface: "#17171a", surface2: "#242429", line: "#44444a", mist: "#aaaab0", pearl: "#f5f5f6", accent: "#d0d0d5", accent2: "#0d0d0f", gold: "#242429" },
};

function Rating({ value }: { value: number }) {
  return <div aria-label={`${value} out of 7, ${RATING_WORDS[value]}`} className="rating">{Array.from({ length: 7 }, (_, i) => <SeaGlyph key={i} name="coral" className={i < value ? "is-filled" : ""} style={i < value ? { color: "#f97316", fill: "#f97316" } : undefined} />)}</div>;
}

function RatingPicker({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  return (
    <fieldset>
      <legend className="coria-label">Your rating</legend>
      <div className="rating-picker" role="radiogroup">
        {Array.from({ length: 7 }, (_, i) => i + 1).map((rating) => {
          const isSelected = rating <= value;
          return (
            <button
              key={rating}
              type="button"
              role="radio"
              aria-checked={value === rating}
              onClick={() => onChange(rating)}
              className={isSelected ? "is-selected" : ""}
              style={
                isSelected
                  ? { backgroundColor: "#ffa05c", borderColor: "#f5d058", color: "#061522" }
                  : { color: "var(--pearl)" }
              }
            >
              {rating}
            </button>
          );
        })}
      </div>
      <p className="field-help">{RATING_WORDS[value]} · {value}/7</p>
    </fieldset>
  );
}

function Avatar({ profile, large = false, adjustable = false, onPhotoPositionChange }: { profile: Profile; large?: boolean; adjustable?: boolean; onPhotoPositionChange?: (x: number, y: number) => void }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);

  const pet = PETS.find((item) => item.id === profile.pet);
  return (
    <div
      className={large ? "avatar avatar-large" : "avatar"}
      style={{ position: "relative", borderRadius: "50%", overflow: "visible", display: "flex", alignItems: "center", justifyContent: "center" }}
    >
      <div style={{ width: "100%", height: "100%", borderRadius: "50%", overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center" }}>
        {mounted && profile.avatarImage ? (
          <ImageFrame
            src={profile.avatarImage}
            alt="Profile photo"
            fit={profile.avatarFit}
            positionX={profile.avatarX}
            positionY={profile.avatarY}
            zoom={profile.avatarZoom / 100}
            className="avatar-image-frame"
            interactive={adjustable}
            onPositionChange={onPhotoPositionChange}
          />
        ) : (
          <CircleUserRound style={{ width: "100%", height: "100%", padding: "4px" }} />
        )}
      </div>
      <span
        className="pet-badge"
        title={pet?.label}
        style={{
          position: "absolute",
          bottom: "0px",
          right: "0px",
          width: large ? "32px" : "24px",
          height: large ? "32px" : "24px",
          borderRadius: "50%",
          backgroundColor: "var(--surface)",
          border: "2px solid var(--line)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          boxShadow: "0 2px 4px rgba(0,0,0,0.2)",
          zIndex: 2,
        }}
      >
        <SeaGlyph name={profile.pet} style={{ width: "60%", height: "60%" }} />
      </span>
    </div>
  );
}

function ImageFrame({ src, alt, fit, positionX, positionY, zoom = 1, className = "", interactive = false, onPositionChange }: {
  src: string;
  alt: string;
  fit: ImageFit;
  positionX: number;
  positionY: number;
  zoom?: number;
  className?: string;
  interactive?: boolean;
  onPositionChange?: (x: number, y: number) => void;
}) {
  const dragStart = useRef<{ pointerId: number; x: number; y: number; positionX: number; positionY: number } | null>(null);
  const clamp = (value: number) => Math.max(0, Math.min(100, value));

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!interactive || fit !== "cover" || !onPositionChange) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    dragStart.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, positionX, positionY };
  };
  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const start = dragStart.current;
    if (!start || start.pointerId !== event.pointerId || !onPositionChange) return;
    const frame = event.currentTarget.getBoundingClientRect();
    const image = event.currentTarget.querySelector("img");
    if (!image || !image.naturalWidth || !image.naturalHeight) return;
    const scale = Math.max(frame.width / image.naturalWidth, frame.height / image.naturalHeight) * zoom;
    const overflowX = Math.max(0, image.naturalWidth * scale - frame.width);
    const overflowY = Math.max(0, image.naturalHeight * scale - frame.height);
    const deltaX = overflowX ? ((event.clientX - start.x) / overflowX) * 100 : 0;
    const deltaY = overflowY ? ((event.clientY - start.y) / overflowY) * 100 : 0;
    onPositionChange(clamp(start.positionX - deltaX), clamp(start.positionY - deltaY));
  };
  const stopDragging = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (dragStart.current?.pointerId === event.pointerId) dragStart.current = null;
  };

  return (
    <div
      className={`image-frame image-frame-${fit} ${interactive && fit === "cover" ? "is-draggable" : ""} ${className}`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={stopDragging}
      onPointerCancel={stopDragging}
    >
      <img src={src} alt={alt} draggable={false} style={{ objectFit: fit, objectPosition: `${positionX}% ${positionY}%`, transform: `scale(${zoom})` }} />
      {interactive && fit === "cover" && <span className="image-frame-hint">Drag image to reposition</span>}
    </div>
  );
}

export default function CoriaPage() {
  const [authenticated, setAuthenticated] = useState(false);
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [workspaceLoaded, setWorkspaceLoaded] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "signup">("login");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [view, setView] = useState<"overview" | "reviews-circles" | "friends" | "profile">("overview");
  
  const [profile, setProfile] = useState<Profile>({ 
  name: "Alessandro Cifuentes Casafont", 
  handle: "@alecifu9696", 
  bio: "",
  showRatingAverages: true,
  showLifetimeStats: true,
  avatarImage: "", 
  avatarFit: "cover",
  avatarZoom: 100,
  avatarX: 50,
  avatarY: 50,
  pet: "turtle", 
  palette: "ocean", 
  interests: [{ mediaType: "Movie", genre: "Western" }, { mediaType: "Video Game", genre: "RPG" }] 
}); 

  const [draft, setDraft] = useState(profile);
  const [editing, setEditing] = useState(false);
  const [interestType, setInterestType] = useState("Book");
  const [interestGenre, setInterestGenre] = useState("");
  const [pearls, setPearls] = useState(0);
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [groups, setGroups] = useState<RatingGroup[]>([]);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [friends, setFriends] = useState<Friend[]>([]);
  const [friendRequests, setFriendRequests] = useState<Friend[]>([]);
  const [friendSearch, setFriendSearch] = useState("");
  const [friendResults, setFriendResults] = useState<Friend[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);
  const [communityFeed, setCommunityFeed] = useState<CommunityActivity[]>([]);
  const [viewedProfile, setViewedProfile] = useState<PublicProfileData | null>(null);
  const [editingPost, setEditingPost] = useState<CommunityActivity | null>(null);
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [messageDraft, setMessageDraft] = useState("");
  const [lifetimeStats, setLifetimeStats] = useState<LifetimeStats>({ reviewCount: 0, circleCount: 0 });
  const [collectionName, setCollectionName] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState<string | null>(null);
  const [activeGroupId, setActiveGroupId] = useState<string | null>(null);
  const [invite, setInvite] = useState("");
  const [circleReview, setCircleReview] = useState("");
  const [circleRating, setCircleRating] = useState(5);
  const [entry, setEntry] = useState({ title: "", type: "book", customType: "", status: "Completed", rating: 5, review: "", notes: "", coverImage: "", coverFit: "contain" as ImageFit, coverX: 50, coverY: 50, collectionId: "", createCircle: false, privateCircle: false });

  useEffect(() => {
    try {
      const storedProfile = localStorage.getItem("coria_profile");
      if (storedProfile) {
        const parsed = JSON.parse(storedProfile);
        if (parsed && typeof parsed === "object") {
          const restored = { ...profile, ...parsed, showLifetimeStats: parsed.showLifetimeStats ?? true } as Profile;
          setProfile(restored);
          setDraft(restored);
        }
      }
    } catch {
      localStorage.removeItem("coria_profile");
    } finally {
      setProfileLoaded(true);
    }
  // Restore the saved profile once when the app starts.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  
  const activePalette = PALETTES[(!authenticated || editing) ? draft.palette : profile.palette];
  const paletteStyle = {
    "--abyss": activePalette.abyss, "--deep": activePalette.deep, "--surface": activePalette.surface,
    "--surface-2": activePalette.surface2, "--line": activePalette.line, "--mist": activePalette.mist,
    "--pearl": activePalette.pearl, "--seafoam": activePalette.accent, "--coral": activePalette.accent2,
    "--gold": activePalette.gold,
  } as CSSProperties;

  useEffect(() => {
    const root = document.documentElement;
    Object.entries(paletteStyle).forEach(([name, value]) => root.style.setProperty(name, String(value)));
  }, [paletteStyle]);

  useEffect(() => {
    if (!userId || !workspaceLoaded) return;
    const timer = window.setTimeout(async () => {
      const supabase = createSupabaseClient();
      const { error } = await supabase.from("user_workspaces").upsert({
        user_id: userId,
        data: { media, groups, collections, friends, posts, lifetimeStats, pearls },
        updated_at: new Date().toISOString(),
      }, { onConflict: "user_id" });
      if (error) setToast(`Could not save your workspace: ${error.message}`);
    }, 500);
    return () => window.clearTimeout(timer);
  }, [userId, workspaceLoaded, media, groups, collections, friends, posts, lifetimeStats, pearls]);

  const notify = (message: string) => { setToast(message); window.setTimeout(() => setToast(null), 2600); };
  const currentGroup = groups.find((group) => group.id === activeGroupId);
  const filteredMedia = useMemo(() => media.filter((item) => (activeTab === "all" || item.type === activeTab) && [item.title, item.type, item.review].some((value) => value.toLowerCase().includes(search.toLowerCase()))), [activeTab, media, search]);
  const refreshFriendships = async () => {
    const { data, error } = await createSupabaseClient().rpc("get_my_friendships");
    if (error) throw error;
    const rows = (data ?? []) as Array<{ id: string; peer_id: string; peer_name: string; peer_handle: string; peer_avatar: string | null; status: string; incoming: boolean }>;
    setFriends(rows.filter((row) => row.status === "accepted").map((row) => ({ id: row.peer_id, requestId: row.id, name: row.peer_name || "Coria member", username: row.peer_handle || "", avatarImage: row.peer_avatar || undefined, status: "friends" })));
    setFriendRequests(rows.filter((row) => row.status === "pending").map((row) => ({ id: row.peer_id, requestId: row.id, name: row.peer_name || "Coria member", username: row.peer_handle || "", avatarImage: row.peer_avatar || undefined, status: "pending", incoming: row.incoming })));
  };
  const refreshCommunityFeed = async () => {
    const { data, error } = await createSupabaseClient().rpc("get_social_feed", { p_limit: 50 });
    if (error) throw error;
    const rows = (data ?? []) as Array<Record<string, any>>;
    setCommunityFeed(rows.map((row) => ({
      id: row.id, kind: row.kind, userId: row.user_id, author: row.author_name || "Coria member",
      handle: row.author_handle || "", avatarImage: row.author_avatar || undefined,
      imageUrl: row.image_url || undefined,
      content: row.content || "", mediaTitle: row.media_title || undefined, mediaType: row.media_type || undefined,
      rating: row.rating ?? undefined, coverImage: row.cover_image || undefined, createdAt: row.created_at,
    })));
  };
  const refreshConversations = async () => {
    const { data, error } = await createSupabaseClient().rpc("get_my_conversations");
    if (error) throw error;
    setConversations(((data ?? []) as Array<Record<string, any>>).map((row) => ({
      id: row.conversation_id, peerId: row.peer_id, peerName: row.peer_name || "Coria member",
      peerHandle: row.peer_handle || "", peerAvatar: row.peer_avatar || undefined,
      lastMessage: row.last_message || undefined, lastMessageAt: row.last_message_at || undefined,
    })));
  };
  const refreshMyPosts = async (ownerId: string, author: string, handle: string) => {
    const { data, error } = await createSupabaseClient().from("social_posts")
      .select("id,body,image_url,created_at").eq("user_id", ownerId).order("created_at", { ascending: false });
    if (error) throw error;
    setPosts((data ?? []).map((post) => ({
      id: post.id, author, handle, text: post.body, imageUrl: post.image_url || undefined, createdAt: post.created_at,
    })));
  };
  const openPublicProfile = async (profileId: string) => {
    const { data, error } = await createSupabaseClient().rpc("get_public_profile", { p_user_id: profileId });
    if (error) { notify(`Could not load this profile: ${error.message}`); return; }
    if (!data) { notify("This profile is no longer available."); return; }
    setViewedProfile(data as PublicProfileData);
  };
  const savePostEdit = async (post: CommunityActivity, body: string, photo?: File, removeImage = false) => {
    if (!userId || post.kind !== "post") return false;
    const content = body.trim();
    if (!content && !photo && (!post.imageUrl || removeImage)) { notify("A post needs text or a photo."); return false; }
    if (photo && (!photo.type.startsWith("image/") || photo.size > 5 * 1024 * 1024)) { notify("Choose an image up to 5 MB."); return false; }
    const supabase = createSupabaseClient();
    let imageUrl = removeImage ? undefined : post.imageUrl;
    let uploadedPath: string | undefined;
    if (photo) {
      const extension = photo.type === "image/jpeg" ? "jpg" : photo.type.split("/")[1]?.replace(/[^a-z0-9]/gi, "") || "img";
      uploadedPath = `${userId}/${crypto.randomUUID()}.${extension}`;
      const { error } = await supabase.storage.from("social-post-images").upload(uploadedPath, photo, { contentType: photo.type, upsert: false });
      if (error) { notify(`Could not upload the photo: ${error.message}`); return false; }
      imageUrl = supabase.storage.from("social-post-images").getPublicUrl(uploadedPath).data.publicUrl;
    }
    const { data, error } = await supabase.from("social_posts").update({ body: content, image_url: imageUrl || null })
      .eq("id", post.id).eq("user_id", userId).select("id").maybeSingle();
    if (error || !data) {
      if (uploadedPath) await supabase.storage.from("social-post-images").remove([uploadedPath]);
      notify(error ? `Could not update your post: ${error.message}` : "You can only edit your own posts.");
      return false;
    }
    if (post.imageUrl && (removeImage || photo)) {
      const oldPath = post.imageUrl.split("/social-post-images/")[1];
      if (oldPath) await supabase.storage.from("social-post-images").remove([oldPath]);
    }
    setCommunityFeed((items) => items.map((item) => item.id === post.id ? { ...item, content, imageUrl } : item));
    setPosts((items) => items.map((item) => item.id === post.id ? { ...item, text: content, imageUrl } : item));
    notify("Post updated.");
    return true;
  };
  const deletePost = async (postId: string, imageUrl?: string) => {
    if (!userId || !window.confirm("Delete this post? This cannot be undone.")) return;
    const { error, count } = await createSupabaseClient().from("social_posts").delete({ count: "exact" }).eq("id", postId).eq("user_id", userId);
    if (error) { notify(`Could not delete your post: ${error.message}`); return; }
    setCommunityFeed((items) => items.filter((item) => item.id !== postId));
    setPosts((items) => items.filter((item) => item.id !== postId));
    if (imageUrl) {
      const path = imageUrl.split("/social-post-images/")[1];
      if (path) await createSupabaseClient().storage.from("social-post-images").remove([path]);
    }
    notify(count === 0 ? "Post removed from your feed." : "Post deleted.");
  };
  const openConversation = async (friend: Friend) => {
    const { data, error } = await createSupabaseClient().rpc("create_friend_conversation", { p_friend_id: friend.id });
    if (error || !data) { notify(error?.message || "Could not open this conversation."); return; }
    const id = typeof data === "string" ? data : (data as any).conversation_id;
    setActiveConversationId(id);
    await refreshConversations();
  };
  const loadConversationMessages = async (conversationId: string) => {
    const { data, error } = await createSupabaseClient().from("messages")
      .select("id,conversation_id,author_id,body,created_at").eq("conversation_id", conversationId).order("created_at", { ascending: true });
    if (error) { notify(`Could not load messages: ${error.message}`); return; }
    setChatMessages((data ?? []) as ChatMessage[]);
  };
  const sendMessage = async () => {
    const body = messageDraft.trim();
    if (!body || !activeConversationId || !userId) return;
    const { error } = await createSupabaseClient().from("messages").insert({ conversation_id: activeConversationId, author_id: userId, body });
    if (error) { notify(`Could not send message: ${error.message}`); return; }
    setMessageDraft("");
    await Promise.all([loadConversationMessages(activeConversationId), refreshConversations()]);
  };
  const refreshRatingCircles = async () => {
    const { data, error } = await createSupabaseClient().rpc("list_rating_circles", { p_limit: 100 });
    if (error) throw error;
    const rows = (data ?? []) as Array<Record<string, any>>;
    setGroups(rows.map((row) => ({
      id: row.id, clientId: row.client_id, ownerId: row.owner_id, membershipStatus: row.membership_status || undefined,
      mediaTitle: row.media_title, mediaType: row.media_type, creator: row.creator || "Coria member", creatorHandle: row.creator_handle || "",
      isPrivate: row.is_private, coverImage: row.cover_image || undefined, coverFit: row.cover_fit,
      coverX: row.cover_x ?? 50, coverY: row.cover_y ?? 50,
      members: (row.members ?? []).map((member: any) => member.name || "Coria member"),
      memberIds: (row.members ?? []).map((member: any) => member.user_id),
      pendingRequests: (row.pending_requests ?? []).map((request: any) => ({ membershipId: request.membership_id, userId: request.user_id, name: request.name || "Coria member", handle: request.handle || "" })),
      reviews: (row.reviews ?? []).map((review: any) => ({ id: review.id, userId: review.user_id, author: review.author || "Coria member", rating: review.rating, review: review.review })),
    })));
  };

  useEffect(() => {
    const query = friendSearch.trim();
    if (!authenticated || query.replace(/^@/, "").trim().length < 2) {
      setFriendResults([]);
      return;
    }
    const timer = window.setTimeout(async () => {
      const { data, error } = await createSupabaseClient().rpc("search_people", { p_query: query });
      if (error) { setAuthError(error.message); return; }
      const rows = (data ?? []) as Array<{ id: string; handle: string; display_name: string; avatar_url: string | null; relationship: Friend["relationship"] }>;
      setFriendResults(rows.map((row) => ({ id: row.id, name: row.display_name || "Coria member", username: row.handle || "", avatarImage: row.avatar_url || undefined, relationship: row.relationship })));
    }, 250);
    return () => window.clearTimeout(timer);
  }, [friendSearch, authenticated]);

  useEffect(() => {
    if (!authenticated || view !== "overview") return;
    refreshCommunityFeed().catch((error: unknown) => notify(error instanceof Error ? error.message : "Could not load community activity."));
  // Refresh the public feed when returning to Overview.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authenticated, view]);
  useEffect(() => {
    if (!authenticated || view !== "friends") return;
    refreshFriendships().catch((error: unknown) => notify(error instanceof Error ? error.message : "Could not refresh friend requests."));
  // Refresh requests whenever the user opens the Friends section.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authenticated, view]);
  useEffect(() => {
    if (!authenticated || !activeConversationId) return;
    const supabase = createSupabaseClient();
    void loadConversationMessages(activeConversationId);
    const channel = supabase.channel(`conversation:${activeConversationId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "messages", filter: `conversation_id=eq.${activeConversationId}` }, () => {
        void loadConversationMessages(activeConversationId);
        void refreshConversations();
      }).subscribe();
    return () => { void supabase.removeChannel(channel); };
  // Refresh messages when the selected conversation changes.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authenticated, activeConversationId]);
  const ratingAverages = useMemo(() => {
    const totals = new Map<string, { total: number; count: number }>();
    media.forEach((item) => {
      const normalizedType = item.type.trim().toLowerCase();
      const label = MEDIA_TYPES.find((type) => type.toLowerCase() === normalizedType)
        ?? normalizedType.replace(/\b\w/g, (character) => character.toUpperCase());
      const current = totals.get(label) ?? { total: 0, count: 0 };
      totals.set(label, { total: current.total + item.coralRating, count: current.count + 1 });
    });
    return Array.from(totals, ([mediaType, value]) => ({
      mediaType,
      average: (value.total / value.count).toFixed(1),
      count: value.count,
    })).sort((a, b) => a.mediaType.localeCompare(b.mediaType));
  }, [media]);
  const addFriend = async (friend: Friend) => {
    if (!userId) return;
    const supabase = createSupabaseClient();
    let error: { message: string } | null = null;
    if (friend.relationship === "received") {
      const result = await supabase.from("friend_requests").update({ status: "accepted", updated_at: new Date().toISOString() })
        .eq("requester_id", friend.id).eq("addressee_id", userId).eq("status", "pending");
      error = result.error;
    } else if (friend.relationship !== "sent" && friend.relationship !== "friends") {
      const result = await supabase.from("friend_requests").insert({ requester_id: userId, addressee_id: friend.id });
      error = result.error;
    }
    if (error) { notify(error.message.includes("friend_requests_one_edge_idx") ? "A friend request is already waiting for you." : `Could not update friendship: ${error.message}`); return; }
    await refreshFriendships();
    setFriendSearch("");
    notify(friend.relationship === "received" ? `${friend.name} is now your friend.` : `Friend request sent to ${friend.name}.`);
  };
  
  useEffect(() => { if (!activeGroupId) return; const handler = (event: KeyboardEvent) => event.key === "Escape" && setActiveGroupId(null); document.addEventListener("keydown", handler); document.body.style.overflow = "hidden"; return () => { document.removeEventListener("keydown", handler); document.body.style.overflow = ""; }; }, [activeGroupId]);

  const onImage = (event: ChangeEvent<HTMLInputElement>) => { 
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      notify("Choose an image file for your profile photo.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      notify("Choose a profile photo smaller than 5 MB.");
      return;
    }
    const reader = new FileReader(); 
    reader.onload = () => { 
      const image = reader.result; 
      if (typeof image === "string") {
        setDraft((value) => ({ ...value, avatarImage: image }));
        setProfile((prev) => ({ ...prev, avatarImage: image }));
      } 
    }; 
    reader.readAsDataURL(file); 
  };

  const saveProfile = async (event: FormEvent) => {
    event.preventDefault();
    if (!draft.name.trim() || !userId) return;
    const next = { ...draft, handle: draft.handle.startsWith("@") ? draft.handle : `@${draft.handle}` };
    const { error } = await createSupabaseClient().from("profiles").upsert({
      id: userId, handle: next.handle, display_name: next.name, bio: next.bio, avatar_url: next.avatarImage || null,
      settings: next, updated_at: new Date().toISOString(),
    }, { onConflict: "id" });
    if (error) { notify(`Could not save your profile: ${error.message}`); return; }
    setProfile(next);
    setDraft(next);
    setEditing(false);
    notify("Profile saved to Supabase.");
  };

  const enterWithUser = async (user: User) => {
    const supabase = createSupabaseClient();
    setMedia([]); setGroups([]); setCollections([]); setPosts([]);
    setLifetimeStats({ reviewCount: 0, circleCount: 0 }); setPearls(0);
    const [{ data: profileRow, error: profileError }, { data: workspaceRow, error: workspaceError }] = await Promise.all([
      supabase.from("profiles").select("display_name,handle,bio,settings").eq("id", user.id).maybeSingle(),
      supabase.from("user_workspaces").select("data").eq("user_id", user.id).maybeSingle(),
    ]);
    if (profileError) throw profileError;
    if (workspaceError) throw workspaceError;
    if (profileRow) {
      const settings = profileRow.settings && typeof profileRow.settings === "object" ? profileRow.settings : {};
      const restored = { ...profile, ...settings, name: profileRow.display_name || profile.name, handle: profileRow.handle || profile.handle, bio: profileRow.bio || "", showLifetimeStats: settings.showLifetimeStats ?? true } as Profile;
      setProfile(restored);
      setDraft(restored);
    }
    if (workspaceRow?.data) {
      const data = workspaceRow.data as Record<string, any>;
      if (Array.isArray(data.media)) setMedia(data.media);
      if (Array.isArray(data.groups)) setGroups(data.groups);
      if (Array.isArray(data.collections)) setCollections(data.collections);
      if (data.lifetimeStats) setLifetimeStats(data.lifetimeStats);
      if (typeof data.pearls === "number") setPearls(data.pearls);
    }
    setUserId(user.id);
    setWorkspaceLoaded(true);
    setAuthenticated(true);
    setAuthError("");
    setView("overview");
    try {
      await Promise.all([
        refreshFriendships(), refreshRatingCircles(), refreshCommunityFeed(), refreshConversations(),
        refreshMyPosts(user.id, profileRow?.display_name || profile.name, profileRow?.handle || profile.handle),
      ]);
    } catch (error) {
      notify(error instanceof Error ? `Some community data could not be loaded: ${error.message}` : "Some community data could not be loaded.");
    }
  };

  useEffect(() => {
    let active = true;
    const supabase = createSupabaseClient();

    supabase.auth.getSession()
      .then(async ({ data, error }) => {
        if (!active) return;
        if (error) throw error;
        if (data.session?.user) await enterWithUser(data.session.user);
      })
      .catch((error: unknown) => {
        if (active) setAuthError(error instanceof Error ? error.message : "Could not restore your session.");
      })
      .finally(() => {
        if (active) setProfileLoaded(true);
      });

    return () => { active = false; };
  // OAuth returns to this page; getSession restores the session from the callback URL.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleGoogleAuth = async () => {
    setAuthError("");
    setAuthBusy(true);
    try {
      const { error } = await createSupabaseClient().auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: window.location.origin },
      });
      if (error) throw error;
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : "Could not start Google sign-in.");
      setAuthBusy(false);
    }
  };

  const handleAuth = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAuthError("");
    setAuthBusy(true);
    try {
      const supabase = createSupabaseClient();
      if (authMode === "signup") {
        const signupProfile = { ...draft, handle: draft.handle.startsWith("@") ? draft.handle : `@${draft.handle}` };
        const { data, error } = await supabase.auth.signUp({
          email: authEmail.trim(), password: authPassword,
          options: { data: { name: signupProfile.name, handle: signupProfile.handle } },
        });
        if (error) throw error;
        if (!data.session || !data.user) {
          setAuthError("Check your email to confirm your account, then sign in here.");
          setAuthMode("login");
          return;
        }
        const { error: profileError } = await supabase.from("profiles").upsert({
          id: data.user.id, handle: signupProfile.handle, display_name: signupProfile.name, bio: signupProfile.bio, avatar_url: signupProfile.avatarImage || null, settings: signupProfile,
        }, { onConflict: "id" });
        if (profileError) throw profileError;
        setProfile(signupProfile);
        setDraft(signupProfile);
        await enterWithUser(data.user);
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({ email: authEmail.trim(), password: authPassword });
        if (error) throw error;
        if (!data.user) throw new Error("Supabase did not return an authenticated user.");
        await enterWithUser(data.user);
      }
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : "Could not connect to Supabase.");
    } finally {
      setAuthBusy(false);
    }
  };

  const logOut = async () => {
    try { await createSupabaseClient().auth.signOut(); }
    finally { setAuthenticated(false); setUserId(null); setWorkspaceLoaded(false); setEditing(false); }
  };

  const createPost = async (text: string, photo?: File) => {
    const content = text.trim();
    if ((!content && !photo) || !userId) return false;
    const supabase = createSupabaseClient();
    let imageUrl: string | undefined;
    if (photo) {
      if (!photo.type.startsWith("image/") || photo.size > 5 * 1024 * 1024) {
        notify("Choose an image up to 5 MB.");
        return false;
      }
      const extension = photo.type === "image/jpeg" ? "jpg" : photo.type.split("/")[1]?.replace(/[^a-z0-9]/gi, "") || "img";
      const path = `${userId}/${crypto.randomUUID()}.${extension}`;
      const { error: uploadError } = await supabase.storage.from("social-post-images").upload(path, photo, { contentType: photo.type, upsert: false });
      if (uploadError) { notify(`Could not upload the photo: ${uploadError.message}`); return false; }
      imageUrl = supabase.storage.from("social-post-images").getPublicUrl(path).data.publicUrl;
    }
    const { data, error } = await createSupabaseClient().from("social_posts")
      .insert({ user_id: userId, body: content, image_url: imageUrl || null }).select("id,created_at").single();
    if (error || !data) {
      if (imageUrl) await supabase.storage.from("social-post-images").remove([imageUrl.split("/social-post-images/")[1]]);
      notify(error?.message || "Could not publish your post."); return false;
    }
    const post = {
      id: data.id,
      author: profile.name,
      handle: profile.handle,
      text: content,
      imageUrl,
      createdAt: data.created_at,
    };
    setPosts((current) => [post, ...current]);
    setCommunityFeed((current) => [{ id: data.id, kind: "post", userId, author: profile.name, handle: profile.handle, avatarImage: profile.avatarImage || undefined, content, imageUrl, createdAt: data.created_at }, ...current]);
    notify("Post published.");
    return true;
  };

  const addInterest = () => { const genre = interestGenre.trim(); if (!genre || draft.interests.some((item) => item.mediaType === interestType && item.genre === genre)) return; setDraft((value) => ({ ...value, interests: [...value.interests, { mediaType: interestType, genre }] })); setInterestGenre(""); };
  const addEntry = async (event: FormEvent) => {
    event.preventDefault();
    if (!entry.title.trim() || !userId) return;

    const id = Date.now().toString();
    const title = entry.title.trim();
    const type = entry.type === "other" ? entry.customType.trim().toLowerCase() || "other" : entry.type;
    const clientGroupId = entry.createCircle ? `group_${id}` : undefined;
    const supabase = createSupabaseClient();
    const reviewRow = {
      author_id: userId, client_id: id, title, media_type: type, status: entry.status,
      rating: entry.rating, review: entry.review, cover_image: entry.coverImage || null,
    };
    const { error: reviewError } = await supabase.from("public_reviews").upsert(reviewRow, { onConflict: "author_id,client_id" });
    if (reviewError) { notify(`Could not save your review: ${reviewError.message}`); return; }

    let groupId: string | undefined;
    if (clientGroupId) {
      const { data: circle, error: circleError } = await supabase.from("rating_circles").insert({
        owner_id: userId, client_id: clientGroupId, work_title: title, media_type: type,
        is_private: entry.privateCircle, cover_image: entry.coverImage || null,
        cover_fit: entry.coverFit, cover_x: entry.coverX, cover_y: entry.coverY,
      }).select("id").single();
      if (circleError || !circle) {
        await supabase.from("public_reviews").delete().eq("author_id", userId).eq("client_id", id);
        notify(`Could not create the rating circle: ${circleError?.message || "No circle returned."}`);
        return;
      }
      groupId = circle.id;
      const { error: circleReviewError } = await supabase.from("rating_circle_reviews").upsert({
        circle_id: circle.id, user_id: userId, rating: entry.rating,
        review: entry.review.trim() || "Initial review logged by creator.",
      }, { onConflict: "circle_id,user_id" });
      if (circleReviewError) {
        await supabase.from("rating_circles").delete().eq("id", circle.id).eq("owner_id", userId);
        await supabase.from("public_reviews").delete().eq("author_id", userId).eq("client_id", id);
        notify(`Could not save the circle review: ${circleReviewError.message}`);
        return;
      }
      setGroups((items) => [{
        id: circle.id, clientId: clientGroupId, ownerId: userId, membershipStatus: "active",
        mediaTitle: title, mediaType: type, creator: profile.name, creatorHandle: profile.handle,
        isPrivate: entry.privateCircle, members: [profile.name], memberIds: [userId], pendingRequests: [],
        coverImage: entry.coverImage || undefined, coverFit: entry.coverFit, coverX: entry.coverX, coverY: entry.coverY,
        reviews: [{ id: `review_${id}`, userId, author: profile.name, rating: entry.rating, review: entry.review.trim() || "Initial review logged by creator." }],
      }, ...items]);
    }

    setMedia((items) => [{
      id,
      title,
      type,
      status: entry.status,
      coralRating: entry.rating,
      review: entry.review,
      privateNotes: entry.notes,
      coverImage: entry.coverImage || undefined,
      coverFit: entry.coverFit,
      coverX: entry.coverX,
      coverY: entry.coverY,
      groupId,
      collectionGroupId: entry.collectionId || undefined,
    }, ...items]);

    if (entry.collectionId) {
      setCollections((items) => items.map((collection) => collection.id === entry.collectionId
        ? { ...collection, reviewIds: [...collection.reviewIds, id] }
        : collection));
    }
    setPearls((value) => value + 10);
    setLifetimeStats((current) => ({ reviewCount: current.reviewCount + 1, circleCount: current.circleCount + (groupId ? 1 : 0) }));
    setEntry({ title: "", type: "book", customType: "", status: "Completed", rating: 5, review: "", notes: "", coverImage: "", coverFit: "contain", coverX: 50, coverY: 50, collectionId: "", createCircle: false, privateCircle: false });
    if (entry.review.trim()) setCommunityFeed((current) => [{
      id: `review_${id}`, kind: "review", userId, author: profile.name, handle: profile.handle,
      avatarImage: profile.avatarImage || undefined, content: entry.review.trim(), mediaTitle: title,
      mediaType: type, rating: entry.rating, coverImage: entry.coverImage || undefined, createdAt: new Date().toISOString(),
    }, ...current]);
    notify(groupId ? "Review saved and rating circle created." : "Review saved to your library.");
  };
  const moveToCollection = (mediaId: string, collectionId: string) => { setMedia((items) => items.map((item) => item.id === mediaId ? { ...item, collectionGroupId: collectionId || undefined } : item)); setCollections((items) => items.map((collection) => ({ ...collection, reviewIds: collection.id === collectionId ? Array.from(new Set([...collection.reviewIds, mediaId])) : collection.reviewIds.filter((id) => id !== mediaId) }))); };
  const createCollection = (event: FormEvent) => { event.preventDefault(); const name = collectionName.trim(); if (!name || collections.some((item) => item.name.toLowerCase() === name.toLowerCase())) return; setCollections((items) => [...items, { id: `collection_${Date.now()}`, name, reviewIds: [] }]); setCollectionName(""); notify("Collection created."); };
  const deleteMedia = async (id: string) => {
    if (!window.confirm("Remove this review from your library?") || !userId) return;
    const { error } = await createSupabaseClient().from("public_reviews").delete().eq("author_id", userId).eq("client_id", id);
    if (error) { notify(`Could not remove your review: ${error.message}`); return; }
    setMedia((items) => items.filter((item) => item.id !== id));
    setCollections((items) => items.map((collection) => ({ ...collection, reviewIds: collection.reviewIds.filter((reviewId) => reviewId !== id) })));
    await refreshCommunityFeed();
    notify("Review removed.");
  };
  const deleteCollection = (id: string) => { if (!window.confirm("Delete this collection? Reviews remain in your library.")) return; setCollections((items) => items.filter((collection) => collection.id !== id)); setMedia((items) => items.map((item) => item.collectionGroupId === id ? { ...item, collectionGroupId: undefined } : item)); notify("Collection deleted."); };
  const joinGroup = async (id: string) => {
    const group = groups.find((item) => item.id === id);
    if (!group || !userId || group.membershipStatus === "active") return;
    const { error } = await createSupabaseClient().from("rating_circle_memberships").insert({
      circle_id: id, user_id: userId, status: group.isPrivate ? "pending" : "active",
    });
    if (error) {
      if (error.code !== "23505") notify(`Could not join the circle: ${error.message}`);
      await refreshRatingCircles();
      return;
    }
    await refreshRatingCircles();
    notify(group.isPrivate ? "Request sent to the circle owner." : "You joined the rating circle.");
  };
  const approve = async (id: string, request: CircleRequest) => {
    const { error } = await createSupabaseClient().from("rating_circle_memberships")
      .update({ status: "active" }).eq("id", request.membershipId).eq("circle_id", id).eq("status", "pending");
    if (error) { notify(`Could not approve the request: ${error.message}`); return; }
    await refreshRatingCircles();
    notify(`${request.name} joined the circle.`);
  };
  const sendInvite = async () => {
    if (!currentGroup || !invite.trim()) return;
    const supabase = createSupabaseClient();
    const { data: results, error: searchError } = await supabase.rpc("search_people", { p_query: invite.trim() });
    if (searchError) { notify(`Could not search for this person: ${searchError.message}`); return; }
    const matches = (results ?? []) as Array<{ id: string; display_name: string; handle: string; relationship: string }>;
    const query = invite.trim().replace(/^@/, "").toLowerCase();
    const person = matches.find((row) => row.handle?.replace(/^@/, "").toLowerCase() === query)
      ?? matches.find((row) => row.display_name?.toLowerCase() === query)
      ?? (matches.length === 1 ? matches[0] : undefined);
    if (!person) { notify("No matching account found. Try a more exact username or name."); return; }
    if (currentGroup.memberIds?.includes(person.id)) { notify("That person is already in the circle."); return; }
    const { error } = await supabase.from("rating_circle_memberships").insert({ circle_id: currentGroup.id, user_id: person.id, status: "active" });
    if (error) { notify(`Could not invite this person: ${error.message}`); return; }
    setInvite("");
    await refreshRatingCircles();
    notify(`${person.display_name} was added to the circle.`);
  };
  const updateCircleCover = async (coverFields: Partial<Pick<RatingGroup, "coverImage" | "coverFit" | "coverX" | "coverY">>) => {
    if (!currentGroup || currentGroup.ownerId !== userId) return;
    const row: Record<string, string | number | null> = {};
    if ("coverImage" in coverFields) row.cover_image = coverFields.coverImage || null;
    if (coverFields.coverFit) row.cover_fit = coverFields.coverFit;
    if (coverFields.coverX !== undefined) row.cover_x = coverFields.coverX;
    if (coverFields.coverY !== undefined) row.cover_y = coverFields.coverY;
    const { error } = await createSupabaseClient().from("rating_circles").update(row).eq("id", currentGroup.id).eq("owner_id", userId!);
    if (error) { notify(`Could not update the circle cover: ${error.message}`); return; }
    setGroups((items) => items.map((group) => group.id === currentGroup.id ? { ...group, ...coverFields } : group));
    setMedia((items) => items.map((item) => item.groupId === currentGroup.id ? { ...item, ...coverFields } : item));
  };

  const postReview = async () => {
    if (!currentGroup || !circleReview.trim() || !userId) return;

    const reviewText = circleReview.trim();
    const isNewCircleReview = !currentGroup.reviews.some((review) => review.userId === userId);
    const mediaItem = media.find((item) => item.groupId === currentGroup.id);
    const { error: circleReviewError } = await createSupabaseClient().from("rating_circle_reviews").upsert({
      circle_id: currentGroup.id, user_id: userId, rating: circleRating, review: reviewText,
    }, { onConflict: "circle_id,user_id" });
    if (circleReviewError) { notify(`Could not post your circle review: ${circleReviewError.message}`); return; }

    const publicReviewId = mediaItem?.id || `circle_${currentGroup.id}`;
    const { error: publicReviewError } = await createSupabaseClient().from("public_reviews").upsert({
      author_id: userId, client_id: publicReviewId, title: currentGroup.mediaTitle,
      media_type: currentGroup.mediaType || "Other", status: "Completed", rating: circleRating, review: reviewText,
      cover_image: currentGroup.coverImage || null,
    }, { onConflict: "author_id,client_id" });
    if (publicReviewError) { notify(`Circle review posted, but could not publish it to the community: ${publicReviewError.message}`); return; }

    setGroups((items) => items.map((group) => {
      if (group.id !== currentGroup.id) return group;
      const existing = group.reviews.find((review) => review.userId === userId);
      return {
        ...group,
        reviews: existing
          ? group.reviews.map((review) => review.userId === userId
              ? { ...review, rating: circleRating, review: reviewText }
              : review)
          : [...group.reviews, {
              id: `review_${Date.now()}`,
              userId,
              author: profile.name,
              rating: circleRating,
              review: reviewText,
            }],
      };
    }));

    if (mediaItem) {
      setMedia((items) => items.map((item) => item.id === mediaItem.id
        ? { ...item, coralRating: circleRating, review: reviewText }
        : item));
    } else {
      const id = `review_${Date.now()}`;
      setMedia((items) => [{
        id: publicReviewId,
        title: currentGroup.mediaTitle,
        type: currentGroup.mediaType || "other",
        status: "Completed",
        coralRating: circleRating,
        review: reviewText,
        privateNotes: "",
        groupId: currentGroup.id,
      }, ...items]);
    }

    if (isNewCircleReview) setLifetimeStats((current) => ({ ...current, reviewCount: current.reviewCount + 1 }));
    setCircleReview("");
    await refreshCommunityFeed();
    notify("Circle review posted.");
  };
  
  if (!authenticated) {
    return (
      <main className="auth-page">
        <section className="auth-card">
          {!profileLoaded ? (
            <p className="eyebrow auth-loading" role="status">Loading your profile…</p>
          ) : (
            <>
              <div className="brand-lockup"><Waves /><span>Coria</span></div>
              <p className="eyebrow">{authMode === "login" ? "Welcome back" : "Join Coria"}</p>
              <h1>{authMode === "login" ? "Enter your sanctuary." : "Create your account."}</h1>
              <button className="secondary-button auth-google-button" type="button" onClick={handleGoogleAuth} disabled={authBusy}>
                <svg aria-hidden="true" viewBox="0 0 48 48" width="18" height="18">
                  <path fill="#FFC107" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5.1h6.7c3.9-3.6 6-8.9 6-15Z" />
                  <path fill="#FF3D00" d="M24 44c5.5 0 10.1-1.8 13.5-4.9l-6.7-5.1c-1.8 1.2-4 1.9-6.8 1.9-5.3 0-9.8-3.6-11.4-8.4H5.7v5.3A20 20 0 0 0 24 44Z" />
                  <path fill="#4CAF50" d="M12.6 27.5a12 12 0 0 1 0-7v-5.3H5.7a20 20 0 0 0 0 17.6l6.9-5.3Z" />
                  <path fill="#1976D2" d="M24 12.1c3 0 5.7 1 7.8 3.1l5.8-5.8C34.1 6.1 29.5 4 24 4A20 20 0 0 0 5.7 15.2l6.9 5.3c1.6-4.8 6.1-8.4 11.4-8.4Z" />
                </svg>
                {authBusy ? "Connecting…" : "Continue with Google"}
              </button>
              <p className="auth-divider"><span>or continue with email</span></p>
              <form className="auth-form" onSubmit={handleAuth}>
                {authMode === "signup" && <>
                  <label><span className="coria-label">Name</span><input className="coria-field" required value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} /></label>
                  <label><span className="coria-label">Username</span><input className="coria-field" required value={draft.handle} onChange={(event) => setDraft({ ...draft, handle: event.target.value })} /></label>
                </>}
                <label><span className="coria-label">Email</span><input className="coria-field" type="email" autoComplete="email" required value={authEmail} onChange={(event) => setAuthEmail(event.target.value)} /></label>
                <label><span className="coria-label">Password</span><input className="coria-field" type="password" autoComplete={authMode === "login" ? "current-password" : "new-password"} minLength={6} required value={authPassword} onChange={(event) => setAuthPassword(event.target.value)} /></label>
                {authError && <p className="auth-error" role="alert">{authError}</p>}
                <button className="primary-button auth-login-button" type="submit" disabled={authBusy}>{authBusy ? "Connecting…" : authMode === "login" ? "Log in" : "Create account"}</button>
              </form>
              <button className="auth-mode-toggle" type="button" onClick={() => { setAuthError(""); setAuthMode(authMode === "login" ? "signup" : "login"); }}>{authMode === "login" ? "New to Coria? Create an account" : "Already have an account? Log in"}</button>
            </>
          )}
        </section>
      </main>
    );
  }
  
  const completed = media.filter((item) => item.status === "Completed").length;
  const average = media.length ? (media.reduce((sum, item) => sum + item.coralRating, 0) / media.length).toFixed(1) : "—";
  const myCircles = groups.filter((group) => group.ownerId === userId || group.membershipStatus === "active");
  const discoverableCircles = groups.filter((group) => !group.isPrivate && group.membershipStatus !== "active" && group.ownerId !== userId);
  
  return (
    <main className="app-shell">
      <span className="coral-reef coral-reef-left" aria-hidden="true"><SeaGlyph name="coral" /></span>
      <span className="coral-reef coral-reef-right" aria-hidden="true"><SeaGlyph name="coral" /></span>
      <aside className="sidebar">
        <button className="brand" onClick={() => setView("overview")}><Waves /><span>coria</span></button>
        <nav>
          <button className={view === "overview" ? "is-active" : ""} onClick={() => setView("overview")}><Library /> Overview</button>
          <button className={view === "reviews-circles" ? "is-active" : ""} onClick={() => setView("reviews-circles")}><MessageSquare /> My Reviews & Circles</button>
          <button className={view === "friends" ? "is-active" : ""} onClick={() => setView("friends")}><Users /> Friends</button>
          <button className={view === "profile" ? "is-active" : ""} onClick={() => { setDraft(profile); setView("profile"); }}><CircleUserRound /> Profile & collections</button>
        </nav>
        <div className="sidebar-profile"><Avatar profile={profile} /><div><strong>{profile.name}</strong><span>{profile.handle}</span></div></div>
      </aside>
      <div className="app-content">
        <header className="topbar">
          <div>
            <p className="eyebrow">{view === "overview" ? "Personal media observatory" : view === "reviews-circles" ? "Community & reflections" : view === "friends" ? "Your community" : "Your sanctuary"}</p>
            <h1>{view === "overview" ? "Your media, at a glance." : view === "reviews-circles" ? "My Reviews & Circles" : view === "friends" ? "Friends" : "Profile & collections"}</h1>
          </div>
          <div className="topbar-actions">
            <div className="pearls"><Award /><b>{pearls}</b><span>pearls</span></div>
            <button className="icon-button" title="Log out" onClick={logOut}><LogOut /></button>
          </div>
        </header>
        {view === "overview" ? (
          <div className="page-grid">
            <div className="main-column">
              <section className="overview-post-composer">
                <div className="section-heading"><div><h2>Share a thought</h2><p>Post an update without creating a review.</p></div></div>
                <PostComposer profile={profile} onSubmit={createPost} />
              </section>
              <CommunityFeed items={communityFeed} currentUserId={userId || ""} onOpenProfile={openPublicProfile} onEditPost={setEditingPost} onDeletePost={deletePost} />
              <section className="metrics">
                <Metric label="Completed" value={completed} detail="in your library" />
                <Metric label="Active library" value={media.length} detail="across media" />
                <Metric label="Average rating" value={average} detail="out of 7" />
              </section>
              <section className="section-heading">
                <div><h2>Recently logged</h2><p>Your reviews, reflections, and shared circles.</p></div>
                <span className="section-coral" aria-hidden="true"><SeaGlyph name="coral" /></span>
              </section>
              <div className="library-controls">
                <div className="tabs">{["all", ...MEDIA_TYPES].map((tab) => <button key={tab} onClick={() => setActiveTab(tab)} className={activeTab === tab ? "is-active" : ""}>{tab === "all" ? "All media" : tab}</button>)}</div>
                <label className="search"><Search /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search your library" /></label>
              </div>
              <div className="media-list">
                {filteredMedia.length ? filteredMedia.map((item) => <MediaCard key={item.id} item={item} collections={collections} move={moveToCollection} group={groups.find((group) => group.id === item.groupId)} profile={profile} userId={userId} open={setActiveGroupId} join={joinGroup} remove={deleteMedia} />) : <div className="empty-state"><Library /><p>No media matches that search.</p></div>}
              </div>
            </div>
            <aside className="log-panel">
              <div>
                <p className="eyebrow">New entry</p>
                <h2>Log your media <span aria-hidden="true"><SeaGlyph name="coral" /></span></h2>
                <p>Save a rating, review, private note, and optional circle.</p>
              </div>
              <EntryForm entry={entry} setEntry={setEntry} collections={collections} onSubmit={addEntry} />
            </aside>
          </div>
        ) : view === "reviews-circles" ? (
          <div className="reviews-circles-page" style={{ display: "flex", flexDirection: "column", gap: "2rem" }}>
            <section>
              <div className="section-heading">
                <div><h2>Your Reviews</h2><p>Your ratings and written reflections, updated as you add them.</p></div>
              </div>
              <div className="media-list review-card-grid">
                {media.length > 0 ? (
                  media.map(item => (
                    <EditableReviewCard 
                      key={item.id} 
                      item={item} 
                      onUpdate={async (updatedFields: Partial<MediaItem>) => {
                        if (!userId) return;
                        const dbUpdate: Record<string, unknown> = {};
                        if (updatedFields.review !== undefined) dbUpdate.review = updatedFields.review;
                        if (updatedFields.coralRating !== undefined) dbUpdate.rating = updatedFields.coralRating;
                        if ("coverImage" in updatedFields) dbUpdate.cover_image = updatedFields.coverImage || null;
                        const { error } = await createSupabaseClient().from("public_reviews").update(dbUpdate)
                          .eq("author_id", userId).eq("client_id", item.id);
                        if (error) { notify(`Could not save your review: ${error.message}`); return; }
                        if (("coverImage" in updatedFields || "coverFit" in updatedFields || "coverX" in updatedFields || "coverY" in updatedFields) && item.groupId) {
                          const circleUpdate: Record<string, unknown> = {};
                          if ("coverImage" in updatedFields) circleUpdate.cover_image = updatedFields.coverImage || null;
                          if (updatedFields.coverFit) circleUpdate.cover_fit = updatedFields.coverFit;
                          if (updatedFields.coverX !== undefined) circleUpdate.cover_x = updatedFields.coverX;
                          if (updatedFields.coverY !== undefined) circleUpdate.cover_y = updatedFields.coverY;
                          const { error: circleError } = await createSupabaseClient().from("rating_circles").update(circleUpdate)
                            .eq("id", item.groupId).eq("owner_id", userId);
                          if (circleError) { notify(`Review saved, but the circle cover was not updated: ${circleError.message}`); return; }
                        }
                        setMedia(items => items.map(m => m.id === item.id ? { ...m, ...updatedFields } : m));
                        if (("coverImage" in updatedFields || "coverFit" in updatedFields || "coverX" in updatedFields || "coverY" in updatedFields) && item.groupId) {
                          setGroups(groups => groups.map(group => group.id === item.groupId
                            ? { ...group, ...updatedFields }
                            : group));
                        }
                        refreshCommunityFeed().catch(() => undefined);
                        notify("Review updated.");
                      }} 
                    />
                  ))
                ) : (
                  <div className="empty-state"><MessageSquare /><p>You have not written any reviews yet.</p></div>
                )}
              </div>
            </section>

            <section>
              <div className="section-heading">
                <div><h2>Your Rating Circles</h2><p>Public and private rating circles you are part of or managing.</p></div>
              </div>
              <div className="media-list circle-card-grid">
                {myCircles.length > 0 ? (
                  myCircles.map(group => (
                    <article key={group.id} className="media-card circle-grid-card">
                      {group.coverImage && <img className="media-cover-thumb" src={group.coverImage} alt={`${group.mediaTitle} cover`} style={{ objectFit: group.coverFit ?? "contain", objectPosition: `${group.coverX ?? 50}% ${group.coverY ?? 50}%` }} />}
                      <div className="media-body">
                        <div className="media-card-head">
                          <div>
                            <span className="media-type">{group.isPrivate ? "Private Circle" : "Public Circle"}</span>
                            <h3>{group.mediaTitle}</h3>
                            <small>Created by {group.creator}</small>
                          </div>
                        </div>
                        <div className="circle-row" style={{ marginTop: "1rem" }}>
                          <span><Users /> {group.members.length} members · {group.reviews.length} reviews</span>
                          <button onClick={() => setActiveGroupId(group.id)} className="secondary-button">Open circle</button>
                        </div>
                      </div>
                    </article>
                  ))
                ) : (
                  <div className="empty-state"><Users /><p>You are not part of any rating circles yet.</p></div>
                )}
              </div>
            </section>

            <section>
              <div className="section-heading">
                <div><h2>Explore Public Circles</h2><p>Join other members around the same work.</p></div>
              </div>
              <div className="media-list circle-card-grid">
                {discoverableCircles.length ? discoverableCircles.map((group) => (
                  <article key={group.id} className="media-card circle-grid-card">
                    <div className="media-body">
                      <span className="media-type">{group.mediaType || "Public Circle"}</span>
                      <h3>{group.mediaTitle}</h3>
                      <small>Created by {group.creator} · {group.members.length} members · {group.reviews.length} reviews</small>
                      <button className="secondary-button" onClick={() => joinGroup(group.id)}>Join circle</button>
                    </div>
                  </article>
                )) : <div className="empty-state"><Users /><p>No public circles to discover yet.</p></div>}
              </div>
            </section>

          </div>
        ) : view === "friends" ? (
          <FriendsPage
            query={friendSearch}
            setQuery={setFriendSearch}
            results={friendResults}
            friends={friends}
            requests={friendRequests}
            addFriend={addFriend}
            conversations={conversations}
            openConversation={openConversation}
            openConversationById={setActiveConversationId}
          />
        ) : (
          <ProfilePage profile={profile} pearls={pearls} editing={editing} setEditing={setEditing} draft={draft} setDraft={setDraft} onImage={onImage} onSubmit={saveProfile} interestType={interestType} setInterestType={setInterestType} interestGenre={interestGenre} setInterestGenre={setInterestGenre} addInterest={addInterest} collections={collections} media={media} ratingAverages={ratingAverages} lifetimeStats={lifetimeStats} posts={posts} collectionName={collectionName} setCollectionName={setCollectionName} createCollection={createCollection} deleteCollection={deleteCollection} move={moveToCollection} onEditPost={(post: Post) => setEditingPost({ id: post.id, kind: "post", userId: userId || "", author: post.author, handle: post.handle, content: post.text, imageUrl: post.imageUrl, createdAt: post.createdAt })} onDeletePost={deletePost} />
        )}
      </div>
      {currentGroup && <CircleDrawer group={currentGroup} profile={profile} userId={userId} invite={invite} setInvite={setInvite} sendInvite={sendInvite} approve={approve} close={() => setActiveGroupId(null)} rating={circleRating} setRating={setCircleRating} review={circleReview} setReview={setCircleReview} post={postReview} onCoverChange={updateCircleCover} />}
      {activeConversationId && <ConversationPanel
        conversation={conversations.find((item) => item.id === activeConversationId)}
        messages={chatMessages} userId={userId || ""} draft={messageDraft} setDraft={setMessageDraft}
        send={sendMessage} close={() => setActiveConversationId(null)}
      />}
      {viewedProfile && <PublicProfileDialog profile={viewedProfile} onClose={() => setViewedProfile(null)} />}
      {editingPost && <EditPostDialog post={editingPost} onClose={() => setEditingPost(null)} onSave={async (body, photo, removeImage) => {
        if (await savePostEdit(editingPost, body, photo, removeImage)) setEditingPost(null);
      }} />}
      {toast && <div className="toast" role="status"><Check /> {toast}</div>}
    </main>
  );
}
function FriendsPage({ query, setQuery, results, friends, requests, addFriend, conversations, openConversation, openConversationById }: {
  query: string;
  setQuery: (value: string) => void;
  results: Friend[];
  friends: Friend[];
  requests: Friend[];
  addFriend: (friend: Friend) => void;
  conversations: ConversationSummary[];
  openConversation: (friend: Friend) => void;
  openConversationById: (id: string) => void;
}) {
  return (
    <div className="friends-page">
      <section className="friends-search-panel">
        <div>
          <p className="eyebrow">Find your people</p>
          <h2>Find people on Coria</h2>
          <p>Search by username or name, then send or accept a friend request.</p>
        </div>
        <label className="friends-search">
          <Search aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search name or username"
            aria-label="Search friends by name or username"
          />
        </label>
        {query.trim() && (
          <div className="friend-results" aria-live="polite">
            {results.length ? results.map((friend) => (
              <article className="friend-card" key={friend.id}>
                <div className="friend-identity">
                  <div className="avatar">{friend.avatarImage ? <img src={friend.avatarImage} alt="" /> : <CircleUserRound />}</div>
                  <div><strong>{friend.name}</strong><span>{friend.username}</span></div>
                </div>
                {friend.relationship === "friends" ? <span className="friend-added"><Check /> Friends</span>
                  : friend.relationship === "sent" ? <span className="friend-added">Request pending</span>
                  : <button className="secondary-button" onClick={() => addFriend(friend)}>{friend.relationship === "received" ? <Check /> : <UserPlus />}{friend.relationship === "received" ? " Accept request" : " Add friend"}</button>}
              </article>
            )) : <p className="friend-empty">No users found for “{query}”. Try another username.</p>}
          </div>
        )}
      </section>

      <section className="friends-list-section friend-requests-section">
        <div className="section-heading"><div><h2>Friend requests</h2><p>People who would like to connect with you.</p></div></div>
        {requests.length ? <div className="friend-list">{requests.map((request) => (
          <article className="friend-card" key={request.requestId}>
            <div className="friend-identity">
              <div className="avatar">{request.avatarImage ? <img src={request.avatarImage} alt="" /> : <CircleUserRound />}</div>
              <div><strong>{request.name}</strong><span>{request.username}</span></div>
            </div>
            {request.incoming
              ? <button className="secondary-button" onClick={() => addFriend({ ...request, relationship: "received" })}><Check /> Accept</button>
              : <span className="friend-added">Request sent · waiting for a response</span>}
          </article>
        ))}</div> : <div className="empty-state"><UserPlus /><p>No pending friend requests.</p></div>}
      </section>

      <section className="friends-list-section">
        <div className="section-heading">
          <div><h2>Your Friends</h2><p>{friends.length} {friends.length === 1 ? "friend" : "friends"} in your circle.</p></div>
        </div>
        {friends.length ? (
          <div className="friend-list">
            {friends.map((friend) => (
              <article className="friend-card" key={friend.id}>
                <div className="friend-identity">
                  <div className="avatar">{friend.avatarImage ? <img src={friend.avatarImage} alt="" /> : <CircleUserRound />}</div>
                  <div><strong>{friend.name}</strong><span>{friend.username}</span></div>
                </div>
                <button className="secondary-button" onClick={() => openConversation(friend)}><MessageSquare /> Message</button>
              </article>
            ))}
          </div>
        ) : (
          <div className="empty-state"><Users /><p>Your friends will show up here once you add them.</p></div>
        )}
      </section>
      <section className="friends-list-section">
        <div className="section-heading"><div><h2>Conversations</h2><p>Private messages with your friends.</p></div></div>
        {conversations.length ? <div className="friend-list">{conversations.map((conversation) => (
          <button className="conversation-list-card" key={conversation.id} onClick={() => openConversationById(conversation.id)}>
            <div className="friend-identity"><div className="avatar">{conversation.peerAvatar ? <img src={conversation.peerAvatar} alt="" /> : <CircleUserRound />}</div>
              <div><strong>{conversation.peerName}</strong><span>{conversation.lastMessage || conversation.peerHandle || "Start a conversation"}</span></div>
            </div><MessageSquare aria-hidden="true" />
          </button>
        ))}</div> : <div className="empty-state"><MessageSquare /><p>Message a friend to start a conversation.</p></div>}
      </section>
    </div>
  );
}

function CommunityFeed({ items, currentUserId, onOpenProfile, onEditPost, onDeletePost }: {
  items: CommunityActivity[]; currentUserId: string; onOpenProfile: (id: string) => void;
  onEditPost: (post: CommunityActivity) => void; onDeletePost: (id: string, imageUrl?: string) => void;
}) {
  return (
    <section className="community-feed-section">
      <div className="section-heading"><div><h2>Community Feed</h2><p>Recent posts and public reviews from Coria members.</p></div></div>
      {items.length ? <div className="community-feed-list">
        {items.map((item) => <CommunityFeedCard key={`${item.kind}-${item.id}`} item={item} currentUserId={currentUserId} onOpenProfile={onOpenProfile} onEdit={() => onEditPost(item)} onDelete={() => onDeletePost(item.id, item.imageUrl)} />)}
      </div> : <div className="empty-state community-feed-empty"><Users /><p>Posts and reviews from the community will appear here.</p></div>}
    </section>
  );
}

function CommunityFeedCard({ item, currentUserId, onOpenProfile, onEdit, onDelete }: {
  item: CommunityActivity; currentUserId: string; onOpenProfile: (id: string) => void; onEdit: () => void; onDelete: () => void;
}) {
  return <article className="community-feed-card" key={`${item.kind}-${item.id}`}>
    <div className="community-feed-author">
      <div className="avatar">{item.avatarImage ? <img src={item.avatarImage} alt="" /> : <CircleUserRound />}</div>
      <div><button className="feed-author-link" onClick={() => onOpenProfile(item.userId)}>{item.author}</button><span>{item.handle} · {item.kind === "post" ? "Post" : "Review"}</span></div>
      <time dateTime={item.createdAt}>{new Date(item.createdAt).toLocaleDateString()}</time>
      {item.kind === "post" && item.userId === currentUserId && <div className="post-owner-actions">
        <button aria-label="Edit post" title="Edit post" onClick={onEdit}><Edit2 /></button>
        <button aria-label="Delete post" title="Delete post" onClick={onDelete}><Trash2 /></button>
      </div>}
    </div>
    {item.kind === "review" && <div className="community-feed-work">
      {item.coverImage && <img src={item.coverImage} alt={`${item.mediaTitle} cover`} />}
      <div><span className="media-type">{item.mediaType}</span><h3>{item.mediaTitle}</h3>{item.rating && <Rating value={item.rating} />}</div>
    </div>}
    {item.imageUrl && <img className="community-feed-post-image" src={item.imageUrl} alt={`Photo shared by ${item.author}`} loading="lazy" />}
    {item.content && <p className="community-feed-copy">{item.content}</p>}
  </article>;
}

function EditableReviewCard({ item, onUpdate }: { item: MediaItem; onUpdate: (fields: Partial<MediaItem>) => void }) {
  const [isEditing, setIsEditing] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [reviewText, setReviewText] = useState(item.review);
  const [privateNotes, setPrivateNotes] = useState(item.privateNotes);
  const [rating, setRating] = useState(item.coralRating);
  const [coverImage, setCoverImage] = useState(item.coverImage ?? "");
  const [coverFit, setCoverFit] = useState<ImageFit>(item.coverFit ?? "contain");
  const [coverX, setCoverX] = useState(item.coverX ?? 50);
  const [coverY, setCoverY] = useState(item.coverY ?? 50);

  const handleSave = () => {
    onUpdate({ review: reviewText, privateNotes, coralRating: rating, coverImage: coverImage || undefined, coverFit, coverX, coverY });
    setIsEditing(false);
  };

  return (
    <>
      <article className="media-card review-entry-card">
        {!isEditing ? (
          <>
            <button
              type="button"
              className="review-card-open"
              onClick={() => setShowDetails(true)}
              aria-label={`Open review details for ${item.title}`}
            >
              <div className="review-cover-stage">
                {item.coverImage
                  ? <ImageFrame src={item.coverImage} alt={`${item.title} cover`} fit={item.coverFit ?? "contain"} positionX={item.coverX ?? 50} positionY={item.coverY ?? 50} className="review-cover-image-frame" />
                  : <div className="review-cover-placeholder"><BookOpen /><span>No cover image</span></div>}
              </div>
              <div className="review-card-summary">
                <div className="review-summary-head">
                  <div>
                    <span className="media-type">{item.type}</span>
                    <h3>{item.title}</h3>
                  </div>
                  <div className="score"><Rating value={item.coralRating} /><span>{RATING_WORDS[item.coralRating]}</span></div>
                </div>
                <p className="review-card-excerpt">{item.review || "No written reflection yet."}</p>
                <span className="review-open-hint">Click to read the full review and details</span>
              </div>
            </button>
            <div className="review-card-actions">
              <button className="secondary-button" onClick={() => setIsEditing(true)}>Edit review</button>
            </div>
          </>
        ) : (
          <div className="review-edit-form">
            <CoverImageField label="Work cover image" image={coverImage} onChange={setCoverImage} fit={coverFit} onFitChange={setCoverFit} positionX={coverX} positionY={coverY} onPositionChange={(x, y) => { setCoverX(x); setCoverY(y); }} />
            <RatingPicker value={rating} onChange={setRating} />
            <label>
              <span className="coria-label">Review</span>
              <textarea className="coria-field" rows={3} value={reviewText} onChange={(event) => setReviewText(event.target.value)} />
            </label>
            <label>
              <span className="coria-label"><Lock /> Private notes</span>
              <textarea className="coria-field private-field" rows={2} value={privateNotes} onChange={(event) => setPrivateNotes(event.target.value)} />
            </label>
            <div className="review-card-actions">
              <button className="primary-button" onClick={handleSave}><Check /> Save changes</button>
              <button className="secondary-button" onClick={() => {
                setCoverImage(item.coverImage ?? "");
                setCoverFit(item.coverFit ?? "contain");
                setCoverX(item.coverX ?? 50);
                setCoverY(item.coverY ?? 50);
                setReviewText(item.review);
                setPrivateNotes(item.privateNotes);
                setRating(item.coralRating);
                setIsEditing(false);
              }}>Cancel</button>
            </div>
          </div>
        )}
      </article>

      {showDetails && (
        <div className="review-detail-backdrop" onMouseDown={() => setShowDetails(false)}>
          <section
            className="review-detail-dialog"
            role="dialog"
            aria-modal="true"
            aria-label={`${item.title} review details`}
            onMouseDown={(event) => event.stopPropagation()}
          >
            <header className="review-detail-header">
              <div><p className="eyebrow">Your review</p><h2>{item.title}</h2><span className="media-type">{item.type}</span></div>
              <button className="icon-button" aria-label="Close review details" onClick={() => setShowDetails(false)}><X /></button>
            </header>
            {item.coverImage
              ? <img className="review-detail-cover" src={item.coverImage} alt={`${item.title} cover`} />
              : <div className="review-detail-no-cover"><BookOpen /><span>No cover image added</span></div>}
            <div className="review-detail-rating"><Rating value={item.coralRating} /><strong>{item.coralRating}/7 · {RATING_WORDS[item.coralRating]}</strong></div>
            <section className="review-detail-copy">
              <h3>Review</h3>
              <p>{item.review || "No written reflection yet."}</p>
            </section>
            {item.privateNotes && <section className="review-detail-copy private-note"><Lock /><span><b>Private reflection</b>{item.privateNotes}</span></section>}
            <div className="review-detail-footer">
              <span>Status: {item.status}</span>
              <button className="secondary-button" onClick={() => { setShowDetails(false); setIsEditing(true); }}>Edit review</button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
function ReviewDetailDialog({ item, onClose }: { item: MediaItem; onClose: () => void }) {
  return (
    <div className="review-detail-backdrop" onMouseDown={onClose}>
      <section className="review-detail-dialog" role="dialog" aria-modal="true" aria-label={`${item.title} review details`} onMouseDown={(event) => event.stopPropagation()}>
        <header className="review-detail-header">
          <div><p className="eyebrow">Review details</p><h2>{item.title}</h2><span className="media-type">{item.type}</span></div>
          <button className="icon-button" aria-label="Close review details" onClick={onClose}><X /></button>
        </header>
        {item.coverImage
          ? <img className="review-detail-cover" src={item.coverImage} alt={`${item.title} cover`} />
          : <div className="review-detail-no-cover"><BookOpen /><span>No cover image added</span></div>}
        <div className="review-detail-rating"><Rating value={item.coralRating} /><strong>{item.coralRating}/7 · {RATING_WORDS[item.coralRating]}</strong></div>
        <section className="review-detail-copy"><h3>Review</h3><p>{item.review || "No written reflection yet."}</p></section>
        {item.privateNotes && <section className="review-detail-copy private-note"><Lock /><span><b>Private reflection</b>{item.privateNotes}</span></section>}
        <div className="review-detail-footer"><span>Status: {item.status}</span><button className="secondary-button" onClick={onClose}>Close</button></div>
      </section>
    </div>
  );
}

function CoverImageField({ label, image, onChange, fit, onFitChange, positionX, positionY, onPositionChange }: { label: string; image: string; onChange: (image: string) => void; fit: ImageFit; onFitChange: (fit: ImageFit) => void; positionX: number; positionY: number; onPositionChange: (x: number, y: number) => void }) {
  const [error, setError] = useState("");

  const readImage = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Choose an image file.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Choose an image smaller than 5 MB.");
      return;
    }
    setError("");
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") onChange(reader.result);
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="cover-image-field">
      <label className="upload-field">
        <Upload />
        <span>{label}</span>
        <input type="file" accept="image/*" onChange={readImage} />
      </label>
      <small>JPG, PNG, or another image format · up to 5 MB</small>
      {error && <small className="cover-image-error" role="alert">{error}</small>}
      {image && (
        <div className="cover-image-preview">
          <ImageFrame src={image} alt="Selected work cover preview" fit={fit} positionX={positionX} positionY={positionY} interactive onPositionChange={onPositionChange} className="cover-image-preview-frame" />
          <div className="cover-image-adjustments">
            <label><span>Framing</span><select value={fit} onChange={(event) => onFitChange(event.target.value as ImageFit)}><option value="contain">Fit whole image</option><option value="cover">Fill and crop</option></select></label>
            <small className="image-adjust-help">{fit === "cover" ? "Drag the image preview to reposition it." : "Choose Fill and crop to move the image."}</small>
            <button type="button" className="secondary-button" onClick={() => { onChange(""); setError(""); }}>Remove image</button>
          </div>
        </div>
      )}
    </div>
  );
}

function Metric({ label, value, detail }: { label: string; value: string | number; detail: string }) { return <div className="metric"><span>{label}</span><strong>{value}</strong><small>{detail}</small></div>; }
function EntryForm({ entry, setEntry, collections, onSubmit }: { entry: any; setEntry: (value: any) => void; collections: Collection[]; onSubmit: (event: FormEvent) => void }) { 
  const set = (key: string, value: string | number | boolean) => setEntry((current: any) => ({ ...current, [key]: value })); 
  const selectStyle = { color: "var(--pearl)", backgroundColor: "var(--surface)" };
  return (
    <form className="entry-form" onSubmit={onSubmit}>
      <label>
        <span className="coria-label">Title & creator</span>
        <input className="coria-field" required value={entry.title} onChange={(e) => set("title", e.target.value)} placeholder="e.g. Dune — Frank Herbert" />
      </label>
      <div className="form-row">
        <label>
          <span className="coria-label">Medium</span>
          <select className="coria-field" style={selectStyle} value={entry.type} onChange={(e) => set("type", e.target.value)}>
            {MEDIA_TYPES.map((type) => <option key={type} value={type} style={selectStyle}>{type}</option>)}
            <option value="other" style={selectStyle}>Other</option>
          </select>
        </label>
        <label>
          <span className="coria-label">Status</span>
          <select className="coria-field" style={selectStyle} value={entry.status} onChange={(e) => set("status", e.target.value)}>
            <option style={selectStyle}>Completed</option>
            <option style={selectStyle}>In progress</option>
            <option style={selectStyle}>Planned</option>
            <option style={selectStyle}>Dropped</option>
          </select>
        </label>
      </div>
      {entry.type === "other" && (
        <label>
          <span className="coria-label">Custom medium</span>
          <input className="coria-field" value={entry.customType} onChange={(e) => set("customType", e.target.value)} />
        </label>
      )}
      <CoverImageField label="Work cover image (optional)" image={entry.coverImage} onChange={(image) => set("coverImage", image)} fit={entry.coverFit} onFitChange={(fit) => set("coverFit", fit)} positionX={entry.coverX} positionY={entry.coverY} onPositionChange={(x, y) => { set("coverX", x); set("coverY", y); }} />
      <RatingPicker value={entry.rating} onChange={(value) => set("rating", value)} />
      <label>
        <span className="coria-label">Review</span>
        <textarea className="coria-field" rows={3} value={entry.review} onChange={(e) => set("review", e.target.value)} placeholder="What stayed with you?" />
      </label>
      <label>
        <span className="coria-label"><Lock /> Private notes</span>
        <textarea className="coria-field private-field" rows={2} value={entry.notes} onChange={(e) => set("notes", e.target.value)} placeholder="Only you can see this." />
      </label>
      {collections.length > 0 && (
        <label>
          <span className="coria-label">Collection</span>
          <select className="coria-field" style={selectStyle} value={entry.collectionId} onChange={(e) => set("collectionId", e.target.value)}>
            <option value="" style={selectStyle}>Uncategorized</option>
            {collections.map((collection) => <option key={collection.id} value={collection.id} style={selectStyle}>{collection.name}</option>)}
          </select>
        </label>
      )}
      <label className="switch-row">
        <span><Users /> Create a rating circle<small>Discuss this with others</small></span>
        <input type="checkbox" checked={entry.createCircle} onChange={(e) => set("createCircle", e.target.checked)} />
      </label>
      {entry.createCircle && (
        <label className="switch-row">
          <span><Lock /> Private circle<small>Members must be approved</small></span>
          <input type="checkbox" checked={entry.privateCircle} onChange={(e) => set("privateCircle", e.target.checked)} />
        </label>
      )}
      <button className="primary-button" type="submit"><Plus /> Save entry <span>+10</span></button>
    </form>
  ); 
}
function MediaCard({ item, collections, move, group, profile, userId, open, join, remove }: { item: MediaItem; collections: Collection[]; move: (id: string, collection: string) => void; group?: RatingGroup; profile: Profile; userId: string | null; open: (id: string) => void; join: (id: string) => void; remove: (id: string) => void }) { 
  const [showDetails, setShowDetails] = useState(false);
  const member = group?.ownerId === userId || group?.membershipStatus === "active";
  const pending = group?.membershipStatus === "pending";
  const selectStyle = { color: "var(--pearl)", backgroundColor: "var(--surface)" };
  return (
    <>
    <article className="media-card overview-media-card">
      {item.coverImage
        ? <img className="media-cover-thumb" src={item.coverImage} alt={`${item.title} cover`} style={{ objectFit: item.coverFit ?? "contain", objectPosition: `${item.coverX ?? 50}% ${item.coverY ?? 50}%` }} />
        : <div className="media-mark">{item.type === "book" ? <BookOpen /> : item.type === "music album" ? <Music /> : item.type === "movie" || item.type === "series" ? <Film /> : <Fish />}</div>}
      <div className="media-body">
        <div className="media-card-head">
          <div>
            <span className="media-type">{item.type}</span>
            <h3>{item.title}</h3>
          </div>
          <div className="score"><Rating value={item.coralRating} /><span>{RATING_WORDS[item.coralRating]}</span></div>
        </div>
        {item.review && <p className="review"><MessageSquare /> {item.review}</p>}
        <button className="review-open-button" onClick={() => setShowDetails(true)}>Read review details</button>
        {item.privateNotes && <p className="private-note"><Lock /><span><b>Private reflection</b>{item.privateNotes}</span></p>}
        {group && (
          <div className="circle-row">
            <span><Users /> {group.members.length} in circle · {group.isPrivate ? "Private" : "Public"}</span>
            {member ? <button onClick={() => open(group.id)} className="secondary-button">View circle</button> : pending ? <em>Request pending</em> : <button onClick={() => join(group.id)} className="secondary-button">{group.isPrivate ? "Request to join" : "Join circle"}</button>}
          </div>
        )}
        <div className="media-footer">
          <select style={selectStyle} value={item.collectionGroupId || ""} onChange={(e) => move(item.id, e.target.value)} aria-label={`Move ${item.title} to collection`}>
            <option value="" style={selectStyle}>Uncategorized</option>
            {collections.map((collection) => <option key={collection.id} value={collection.id} style={selectStyle}>{collection.name}</option>)}
          </select>
          <button className="delete-button" onClick={() => remove(item.id)} title="Remove entry"><Trash2 /></button>
        </div>
      </div>
    </article>
    {showDetails && <ReviewDetailDialog item={item} onClose={() => setShowDetails(false)} />}
    </>
  ); 
}
function PostComposer({ profile, onSubmit }: { profile: Profile; onSubmit: (text: string, photo?: File) => Promise<boolean> }) {
  const [text, setText] = useState("");
  const [photo, setPhoto] = useState<File | undefined>();
  const [photoPreview, setPhotoPreview] = useState("");
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!photo) { setPhotoPreview(""); return; }
    const previewUrl = URL.createObjectURL(photo);
    setPhotoPreview(previewUrl);
    return () => URL.revokeObjectURL(previewUrl);
  }, [photo]);
  const publish = async (event: FormEvent) => {
    event.preventDefault();
    const content = text.trim();
    if ((!content && !photo) || busy) return;
    setBusy(true);
    try {
      if (await onSubmit(content, photo)) {
        setText(""); setPhoto(undefined);
        if (fileRef.current) fileRef.current.value = "";
      }
    } finally { setBusy(false); }
  };

  return (
    <form className="post-composer" onSubmit={publish}>
      <Avatar profile={profile} />
      <div className="post-composer-fields">
        <textarea value={text} maxLength={280} rows={3} onChange={(event) => setText(event.target.value)} placeholder="What's on your mind?" aria-label="Write a post" />
        {photo && <div className="post-photo-preview"><img src={photoPreview} alt="Selected post attachment" /><span>{photo.name}</span><button type="button" aria-label="Remove photo" onClick={() => { setPhoto(undefined); if (fileRef.current) fileRef.current.value = ""; }}><X /></button></div>}
        <div className="post-composer-actions"><small>{text.length}/280</small>
          <label className="post-photo-picker"><ImagePlus /> Add photo<input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/avif" onChange={(event) => setPhoto(event.target.files?.[0])} /></label>
          <button type="submit" className="primary-button" disabled={(!text.trim() && !photo) || busy}>{busy ? "Posting…" : <><Send /> Post</>}</button></div>
      </div>
    </form>
  );
}

function ConversationPanel({ conversation, messages, userId, draft, setDraft, send, close }: {
  conversation?: ConversationSummary; messages: ChatMessage[]; userId: string; draft: string;
  setDraft: (value: string) => void; send: () => void; close: () => void;
}) {
  return <div className="conversation-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) close(); }}>
    <section className="conversation-panel" role="dialog" aria-modal="true" aria-label={`Conversation with ${conversation?.peerName || "friend"}`}>
      <header><div><p className="eyebrow">Private conversation</p><h2>{conversation?.peerName || "Friend"}</h2><span>{conversation?.peerHandle}</span></div><button className="icon-button" onClick={close} aria-label="Close conversation"><X /></button></header>
      <div className="conversation-messages" aria-live="polite">
        {messages.length ? messages.map((message) => <article key={message.id} className={`chat-message ${message.author_id === userId ? "is-mine" : ""}`}>
          <p>{message.body}</p><time dateTime={message.created_at}>{new Date(message.created_at).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</time>
        </article>) : <div className="empty-state"><MessageSquare /><p>Say hello to start the conversation.</p></div>}
      </div>
      <form className="conversation-compose" onSubmit={(event) => { event.preventDefault(); send(); }}>
        <textarea value={draft} maxLength={2000} rows={2} onChange={(event) => setDraft(event.target.value)} placeholder="Write a message…" aria-label="Write a message" />
        <button type="submit" className="primary-button" disabled={!draft.trim()}><Send /> Send</button>
      </form>
    </section>
  </div>;
}

function EditPostDialog({ post, onClose, onSave }: {
  post: CommunityActivity; onClose: () => void; onSave: (body: string, photo?: File, removeImage?: boolean) => Promise<void>;
}) {
  const [body, setBody] = useState(post.content);
  const [photo, setPhoto] = useState<File>();
  const [removeImage, setRemoveImage] = useState(false);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!photo) { setPreview(""); return; }
    const url = URL.createObjectURL(photo); setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    try { await onSave(body, photo, removeImage); } finally { setBusy(false); }
  };
  const imageToShow = photo ? preview : removeImage ? "" : post.imageUrl;
  return <div className="conversation-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <form className="edit-post-dialog" role="dialog" aria-modal="true" aria-labelledby="edit-post-title" onSubmit={submit}>
      <header><div><p className="eyebrow">Your post</p><h2 id="edit-post-title">Edit post</h2></div><button type="button" className="icon-button" onClick={onClose} aria-label="Close editor"><X /></button></header>
      <textarea value={body} maxLength={280} rows={5} onChange={(event) => setBody(event.target.value)} placeholder="What's on your mind?" aria-label="Post text" />
      {imageToShow && <div className="edit-post-photo"><img src={imageToShow} alt="Post photo" /><button type="button" className="secondary-button" onClick={() => { setPhoto(undefined); setRemoveImage(true); if (inputRef.current) inputRef.current.value = ""; }}>Remove photo</button></div>}
      <div className="edit-post-actions"><label className="post-photo-picker"><ImagePlus /> {post.imageUrl && !removeImage ? "Replace photo" : "Add photo"}<input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/avif" onChange={(event) => { setPhoto(event.target.files?.[0]); setRemoveImage(false); }} /></label><small>{body.length}/280 · images up to 5 MB</small></div>
      <footer><button type="button" className="secondary-button" onClick={onClose}>Cancel</button><button type="submit" className="primary-button" disabled={busy || (!body.trim() && !imageToShow)}>{busy ? "Saving…" : <><Save /> Save changes</>}</button></footer>
    </form>
  </div>;
}

function PublicProfileDialog({ profile, onClose }: { profile: PublicProfileData; onClose: () => void }) {
  return <div className="conversation-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section className="public-profile-dialog" role="dialog" aria-modal="true" aria-label={`${profile.display_name}'s profile`}>
      <header className="public-profile-header"><div className="avatar avatar-large">{profile.avatar_url ? <img src={profile.avatar_url} alt={`${profile.display_name}'s profile`} /> : <CircleUserRound />}</div><div><p className="eyebrow">Coria member</p><h2>{profile.display_name || "Coria member"}</h2><span>{profile.handle}</span></div><button type="button" className="icon-button" onClick={onClose} aria-label="Close profile"><X /></button></header>
      {profile.bio && <p className="public-profile-bio">{profile.bio}</p>}
      {profile.show_lifetime_stats && <div className="public-profile-stats"><article><strong>{profile.review_count}</strong><span>Reviews</span></article><article><strong>{profile.circle_count}</strong><span>Circles created</span></article></div>}
      {profile.show_rating_averages && <section className="public-profile-section"><h3>Rating averages</h3>{profile.averages.length ? <div className="public-profile-averages">{profile.averages.map((average) => <span key={average.media_type}><strong>{Number(average.average).toFixed(1)}/7</strong> {average.media_type} · {average.count}</span>)}</div> : <p className="public-profile-muted">No ratings shared yet.</p>}</section>}
      <section className="public-profile-section"><h3>Collections</h3>{profile.collections.length ? <div className="public-profile-collections">{profile.collections.map((collection) => <article key={collection.id}><strong>{collection.name}</strong><span>{collection.reviewIds?.length || 0} works</span></article>)}</div> : <p className="public-profile-muted">No collections yet.</p>}</section>
      <section className="public-profile-section"><h3>Recent reviews</h3>{profile.reviews.length ? <div className="public-profile-reviews">{profile.reviews.map((review) => <article key={review.id}>{review.cover_image && <img src={review.cover_image} alt={`${review.title} cover`} />}<div><span className="media-type">{review.media_type}</span><strong>{review.title}</strong><span>{review.rating}/7</span>{review.review && <p>{review.review}</p>}</div></article>)}</div> : <p className="public-profile-muted">No public reviews yet.</p>}</section>
    </section>
  </div>;
}

function ProfilePage({ profile, pearls, editing, setEditing, draft, setDraft, onImage, onSubmit, interestType, setInterestType, interestGenre, setInterestGenre, addInterest, collections, media, ratingAverages, lifetimeStats, posts, collectionName, setCollectionName, createCollection, deleteCollection, move, onEditPost, onDeletePost }: any) { 
  const isLightMode = draft.palette === "pearl";
  const isDarkMode = draft.palette === "midnight";
  
  const statBoxStyle = {
    backgroundColor: isLightMode ? "var(--surface-2)" : isDarkMode ? "var(--surface)" : "var(--deep)",
    borderColor: "var(--line)",
    color: "var(--pearl)"
  };

  return (
    <div className="profile-page">
      <section className="profile-hero">
        {/* Pass draft here so the avatar preview updates live as the user edits */}
        <Avatar profile={draft} large />
        <div>
          <p className="eyebrow">Your sanctuary</p>
          <h2>{draft.name}</h2>
          <p>{draft.handle}</p>
          {draft.bio && <p className="profile-bio">{draft.bio}</p>}
          <div className="interest-list">
            {draft.interests.map((item: Interest, i: number) => <span key={`${item.mediaType}-${item.genre}-${i}`}>{item.mediaType} · {item.genre}</span>)}
          </div>
        </div>
        <div className="profile-stat" style={statBoxStyle}>
          <Award style={{ color: "var(--seafoam)" }} />
          <strong style={{ color: "var(--pearl)" }}>{pearls}</strong>
          <span style={{ color: "var(--mist)" }}>pearl points</span>
        </div>
        <button type="button" className="secondary-button" onClick={() => { if (!editing) setDraft(profile); setEditing((value: boolean) => !value); }}>
          <Settings2 /> {editing ? "Close editor" : "Edit profile"}
        </button>
      </section>
      {editing && (
        <section className="profile-editor">
          <h2>Edit sanctuary</h2>
          <ProfileForm draft={draft} setDraft={setDraft} onImage={onImage} onSubmit={onSubmit} interestType={interestType} setInterestType={setInterestType} interestGenre={interestGenre} setInterestGenre={setInterestGenre} addInterest={addInterest} removeInterest={(index: number) => setDraft((value: Profile) => ({ ...value, interests: value.interests.filter((_, i) => i !== index) }))} submitLabel="Save profile" />
        </section>
      )}
      {profile.showLifetimeStats && <section className="profile-lifetime-stats">
        <Metric label="Reviews all time" value={lifetimeStats.reviewCount} detail="ratings and circle reviews" />
        <Metric label="Rating circles created" value={lifetimeStats.circleCount} detail="all time" />
      </section>}
      {profile.showRatingAverages && <section className="profile-rating-averages">
        <div className="section-heading"><div><h2>Rating averages</h2><p>Your average rating by media type.</p></div></div>
        {ratingAverages.length ? <div className="rating-average-grid">
          {ratingAverages.map((item: { mediaType: string; average: string; count: number }) => (
            <article className="rating-average-card" key={item.mediaType}>
              <span>{item.mediaType}</span>
              <strong>{item.average}<small>/7</small></strong>
              <small>{item.count} {item.count === 1 ? "rating" : "ratings"}</small>
            </article>
          ))}
        </div> : <div className="empty-state"><Award /><p>Add ratings to see averages by media type.</p></div>}
      </section>}
      <section className="profile-posts">
        <div className="section-heading"><div><h2>Your posts</h2><p>Your standalone updates.</p></div></div>
        {posts.length ? <div className="profile-post-list">{posts.map((post: Post) => (
          <article className="profile-post-card" key={post.id}>
            <Avatar profile={profile} />
            <div className="profile-post-content">
              <div className="profile-post-meta"><strong>{post.author}</strong><span>{post.handle} · <time dateTime={post.createdAt}>{new Date(post.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}</time></span></div>
              {post.text && <p>{post.text}</p>}
              {post.imageUrl && <img className="profile-post-image" src={post.imageUrl} alt="Photo in post" loading="lazy" />}
            </div>
            <div className="profile-post-actions"><button type="button" aria-label="Edit post" title="Edit post" onClick={() => onEditPost(post)}><Edit2 /></button><button type="button" aria-label="Delete post" title="Delete post" onClick={() => onDeletePost(post.id, post.imageUrl)}><Trash2 /></button></div>
          </article>
        ))}</div> : <div className="empty-state"><MessageSquare /><p>Your standalone posts will appear here.</p></div>}
      </section>
      <section className="collections">
        <div className="section-heading">
          <div>
            <h2>Collections</h2>
            <p>Organize reviews without changing or losing them.</p>
          </div>
        </div>
        <form className="collection-create" onSubmit={createCollection}>
          <input className="coria-field" value={collectionName} onChange={(e) => setCollectionName(e.target.value)} placeholder="e.g. Favorites, 2026 films" />
          <button className="primary-button"><Plus /> Create collection</button>
        </form>
        <div className="collection-grid">
          {collections.map((collection: Collection) => (
            <CollectionCard key={collection.id} collection={collection} media={media.filter((item: MediaItem) => item.collectionGroupId === collection.id)} collections={collections} move={move} remove={() => deleteCollection(collection.id)} />
          ))}
          <CollectionCard collection={{ id: "uncategorized", name: "Uncategorized", reviewIds: [] }} media={media.filter((item: MediaItem) => !item.collectionGroupId)} collections={collections} move={move} />
        </div>
      </section>
    </div>
  ); 
}
function ProfileForm({ draft, setDraft, onImage, onSubmit, interestType, setInterestType, interestGenre, setInterestGenre, addInterest, removeInterest, submitLabel }: any) { 
  const selectStyle = { color: "var(--pearl)", backgroundColor: "var(--surface)" };
  const [isCustom, setIsCustom] = useState(false);

  const GENRE_BANK: Record<string, string[]> = {
    "Book": ["Fiction", "Non-fiction", "Poetry", "Sci-Fi", "Fantasy", "Mystery", "Biography", "Philosophy"],
    "Movie": ["Action", "Drama", "Sci-Fi", "Western", "Horror", "Documentary", "Comedy", "Thriller"],
    "Series": ["Drama", "Comedy", "Sci-Fi", "Crime", "Animation", "Documentary", "Fantasy"],
    "Music album": ["Rock", "Jazz", "Classical", "Hip Hop", "Electronic", "Ambient", "Pop"],
    "Manga": ["Shonen", "Seinen", "Slice of Life", "Sci-Fi", "Fantasy", "Mystery"],
    "Video game": ["RPG", "Action", "Strategy", "Indie", "Adventure", "Simulation", "Survival"],
    "Concert": ["Live Performance", "Classical", "Rock", "Festival", "Acoustic"],
    "Article": ["Journalism", "Essay", "Scientific", "Tech", "Culture", "Philosophy"],
    "Podcast": ["Interview", "True Crime", "Technology", "History", "Storytelling", "Society"]
  };

  const currentBank = GENRE_BANK[interestType] || [];

  return (
    <form className="profile-form" onSubmit={onSubmit}>
      <div className="form-row">
        <label><span className="coria-label">Name</span><input className="coria-field" required value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} /></label>
        <label><span className="coria-label">Username</span><input className="coria-field" value={draft.handle} onChange={(e) => setDraft({ ...draft, handle: e.target.value })} /></label>
      </div>
      <label>
        <span className="coria-label">About me</span>
        <textarea className="coria-field" rows={3} maxLength={300} value={draft.bio} onChange={(event) => setDraft({ ...draft, bio: event.target.value })} placeholder="A few words about what you love..." />
        <small className="bio-count">{draft.bio.length}/300</small>
      </label>
      <div>
        <span className="coria-label">Profile image</span>
        <label className="upload-field"><Upload /> Choose image<input type="file" accept="image/*" onChange={onImage} /></label>
        {draft.avatarImage && <div className="profile-image-adjustments">
          <div className="profile-image-preview"><Avatar profile={draft} large adjustable onPhotoPositionChange={(avatarX, avatarY) => setDraft((current: Profile) => ({ ...current, avatarX, avatarY }))} /></div>
          <p className="image-adjust-help">{draft.avatarFit === "cover" ? "Drag the photo in the preview to reposition it." : "Choose Fill circle to crop and reposition the photo."}</p>
          <label><span className="coria-label">Photo framing</span><select className="coria-field" value={draft.avatarFit} onChange={(event) => setDraft({ ...draft, avatarFit: event.target.value as ImageFit })}><option value="cover">Fill circle (crop)</option><option value="contain">Fit whole photo</option></select></label>
          <label><span className="coria-label">Zoom · {draft.avatarZoom}%</span><input type="range" min="100" max="220" value={draft.avatarZoom} onChange={(event) => setDraft({ ...draft, avatarZoom: Number(event.target.value) })} /></label>
        </div>}
      </div>
      <div>
        <span className="coria-label">Sea companion</span>
        <div className="pet-grid">{PETS.map((pet) => <button key={pet.id} type="button" onClick={() => setDraft({ ...draft, pet: pet.id })} className={draft.pet === pet.id ? "is-selected" : ""}><span className="pet-icon-container"><SeaGlyph name={pet.id} /></span><small>{pet.label}</small></button>)}</div>
      </div>
      <label className="switch-row profile-visibility-toggle">
        <span><Award /> Show rating averages on my profile<small>Display your average score for each media type</small></span>
        <input type="checkbox" checked={draft.showRatingAverages} onChange={(event) => setDraft({ ...draft, showRatingAverages: event.target.checked })} />
      </label>
      <label className="switch-row profile-visibility-toggle">
        <span><Award /> Show lifetime activity on my profile<small>Display your total reviews and rating circles created</small></span>
        <input type="checkbox" checked={draft.showLifetimeStats} onChange={(event) => setDraft({ ...draft, showLifetimeStats: event.target.checked })} />
      </label>
      <div>
        <span className="coria-label">Color palette</span>
        <div className="palette-grid">{(Object.entries(PALETTES) as [PaletteId, typeof PALETTES[PaletteId]][]).map(([id, palette]) => <button key={id} type="button" className={draft.palette === id ? "is-selected" : ""} onClick={() => setDraft({ ...draft, palette: id })}><i style={{ background: `linear-gradient(135deg, ${palette.abyss}, ${palette.accent2})` }} /><small>{palette.name}</small></button>)}</div>
      </div>
      <div>
        <span className="coria-label">Interests</span>
        <div className="interest-editor">{draft.interests.map((item: Interest, i: number) => <span key={`${item.mediaType}-${item.genre}-${i}`}>{item.mediaType} · {item.genre}<button type="button" onClick={() => removeInterest(i)}><X /></button></span>)}</div>
        <div className="interest-add" style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
          <div style={{ display: "flex", gap: "0.5rem" }}>
            <select className="coria-field" style={selectStyle} value={interestType} onChange={(e) => { setInterestType(e.target.value); setInterestGenre(""); }}>
              {MEDIA_TYPES.map((type) => <option key={type} style={selectStyle}>{type}</option>)}
            </select>
            {!isCustom ? (
              <select className="coria-field" style={selectStyle} value={interestGenre} onChange={(e) => setInterestGenre(e.target.value)}>
                <option value="" disabled style={selectStyle}>Select genre...</option>
                {currentBank.map((genre: string) => <option key={genre} value={genre} style={selectStyle}>{genre}</option>)}
              </select>
            ) : (
              <input className="coria-field" value={interestGenre} onChange={(e) => setInterestGenre(e.target.value)} placeholder="Type custom genre..." autoFocus />
            )}
            <button 
              type="button" 
              className="secondary-button" 
              onClick={() => { setIsCustom(!isCustom); setInterestGenre(""); }} 
              title={isCustom ? "Use genre bank" : "Type custom genre"}
            >
              {isCustom ? "Bank" : "Custom"}
            </button>
            <button type="button" className="secondary-button" onClick={addInterest}>Add</button>
          </div>
        </div>
      </div>
      <button className="primary-button" type="submit"><Check /> {submitLabel}</button>
    </form>
  ); 
}
function CollectionCard({ collection, media, collections, move, remove }: { collection: Collection; media: MediaItem[]; collections: Collection[]; move: (id: string, collection: string) => void; remove?: () => void }) { 
  const [selectedReview, setSelectedReview] = useState<MediaItem | null>(null);
  const selectStyle = { color: "var(--pearl)", backgroundColor: "var(--surface)" };
  return (
    <>
    <article className="collection-card">
      <div className="collection-card-head">
        <div>
          <h3>{collection.name}</h3>
          <p>{media.length} {media.length === 1 ? "review" : "reviews"}</p>
        </div>
        {remove && <button className="delete-button" onClick={remove}><Trash2 /></button>}
      </div>
      {media.length ? media.map((item) => (
        <div key={item.id} className="collection-item">
          {item.coverImage
            ? <img className="collection-cover-thumb" src={item.coverImage} alt={`${item.title} cover`} style={{ objectFit: item.coverFit ?? "contain", objectPosition: `${item.coverX ?? 50}% ${item.coverY ?? 50}%` }} />
            : <div className="collection-cover-placeholder"><BookOpen /></div>}
          <button type="button" className="collection-item-open" onClick={() => setSelectedReview(item)}><b>{item.title}</b><small>{item.type} · {RATING_WORDS[item.coralRating]}</small><span>View review</span></button>
          <select style={selectStyle} value={item.collectionGroupId || ""} onChange={(e) => move(item.id, e.target.value)}>
            <option value="" style={selectStyle}>Uncategorized</option>
            {collections.map((target) => <option key={target.id} value={target.id} style={selectStyle}>{target.name}</option>)}
          </select>
        </div>
      )) : <p className="empty-copy">No reviews here yet.</p>}
    </article>
    {selectedReview && <ReviewDetailDialog item={selectedReview} onClose={() => setSelectedReview(null)} />}
    </>
  ); 
}
function CircleDrawer({ group, profile, userId, invite, setInvite, sendInvite, approve, close, rating, setRating, review, setReview, post, onCoverChange }: any) {
  const owner = group.ownerId === userId;
  return (
    <div className="drawer-backdrop" onMouseDown={close}>
      <section className="circle-drawer" role="dialog" aria-modal="true" aria-label={`${group.mediaTitle} rating circle`} onMouseDown={(event) => event.stopPropagation()}>
        <header>
          <div>
            <p className="eyebrow">{group.isPrivate ? "Private" : "Public"} rating circle</p>
            <h2>{group.mediaTitle}</h2>
            <p>Created by {group.creator}</p>
          </div>
          <button className="icon-button" onClick={close} aria-label="Close circle"><X /></button>
        </header>
        {group.coverImage && <img className="circle-cover-image" src={group.coverImage} alt={`${group.mediaTitle} cover`} />}
        {owner && <section className="admin-panel">
          <h3><ShieldCheck /> Circle administration</h3>
          <CoverImageField label="Circle cover image" image={group.coverImage ?? ""} onChange={(image) => onCoverChange({ coverImage: image || undefined })} fit={group.coverFit ?? "contain"} onFitChange={(coverFit) => onCoverChange({ coverFit })} positionX={group.coverX ?? 50} positionY={group.coverY ?? 50} onPositionChange={(coverX, coverY) => onCoverChange({ coverX, coverY })} />
          {group.pendingRequests.length > 0 && <div className="pending-list">{group.pendingRequests.map((request: CircleRequest) => <span key={request.membershipId}>{request.name} <small>{request.handle}</small><button onClick={() => approve(group.id, request)}>Approve</button></span>)}</div>}
          <div className="invite-row"><input className="coria-field" value={invite} onChange={(event) => setInvite(event.target.value)} placeholder="Invite by name or handle" /><button className="secondary-button" onClick={sendInvite}>Invite</button></div>
        </section>}
        <section>
          <h3>Members · {group.members.length}</h3>
          <ul>{group.members.map((name: string, index: number) => <li key={group.memberIds?.[index] || `${name}-${index}`}>{name} {group.memberIds?.[index] === group.ownerId && <em>(Creator)</em>}</li>)}</ul>
        </section>
        <section className="circle-reviews">
          <h3>Reviews & Discussions</h3>
          <div className="review-list">{group.reviews.map((rev: MemberReview) => <div key={rev.id} className="member-review"><div><b>{rev.author}</b><Rating value={rev.rating} /></div><p>{rev.review}</p></div>)}</div>
          <div className="post-review">
            <h4>Add your perspective</h4>
            <RatingPicker value={rating} onChange={setRating} />
            <textarea className="coria-field" rows={3} value={review} onChange={(event) => setReview(event.target.value)} placeholder="Share your thoughts with the circle..." />
            <button className="primary-button" onClick={post}><Send /> Post review</button>
          </div>
        </section>
      </section>
    </div>
  );
}
