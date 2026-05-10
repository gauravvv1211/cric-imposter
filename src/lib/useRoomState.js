import { useCallback, useEffect, useState } from 'react';
import { sortPlayers } from './gameHelpers';
import { supabase } from './supabase';

export function useRoomState(roomCode, options = {}) {
  const { includeMessages = false } = options;
  const [room, setRoom] = useState(null);
  const [players, setPlayers] = useState([]);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    if (!supabase || !roomCode) {
      setLoading(false);
      return;
    }

    setError('');
    const [roomResult, playersResult, messagesResult] = await Promise.all([
      supabase.from('rooms').select('*').eq('code', roomCode).maybeSingle(),
      supabase.from('players').select('*').eq('room_code', roomCode).order('joined_at', { ascending: true }),
      includeMessages
        ? supabase.from('messages').select('*').eq('room_code', roomCode).order('created_at', { ascending: true })
        : Promise.resolve({ data: [] }),
    ]);

    if (roomResult.error) throw roomResult.error;
    if (playersResult.error) throw playersResult.error;
    if (messagesResult.error) throw messagesResult.error;

    setRoom(roomResult.data);
    setPlayers(sortPlayers(playersResult.data ?? []));
    setMessages(messagesResult.data ?? []);
    setLoading(false);
    return {
      room: roomResult.data,
      players: sortPlayers(playersResult.data ?? []),
      messages: messagesResult.data ?? [],
    };
  }, [includeMessages, roomCode]);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    refresh().catch((err) => {
      if (!mounted) return;
      setError(err.message);
      setLoading(false);
    });

    return () => {
      mounted = false;
    };
  }, [refresh]);

  useEffect(() => {
    if (!supabase || !roomCode) return undefined;

    const channel = supabase
      .channel(`room-state-${roomCode}-${includeMessages ? 'full' : 'base'}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'rooms', filter: `code=eq.${roomCode}` }, refresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'players', filter: `room_code=eq.${roomCode}` }, refresh);

    if (includeMessages) {
      channel.on('postgres_changes', { event: '*', schema: 'public', table: 'messages', filter: `room_code=eq.${roomCode}` }, refresh);
    }

    channel.subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [includeMessages, refresh, roomCode]);

  return { room, players, messages, loading, error, refresh };
}
