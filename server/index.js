const WebSocket = require('ws');
const { v4: uuidv4 } = require('uuid');

const wss = new WebSocket.Server({ port: 8080 });
const rooms = new Map();
const timers = new Map();

console.log('WebSocket server started on port 8080');
console.log('Waiting for connections...');

wss.on('connection', (ws) => {
  console.log('New client connected');
  let hasCreatedRoom = false;
  let currentRoomId = null;
  
  ws.on('message', (data) => {
    try {
      const message = JSON.parse(data);
      console.log('Received message:', message.type);
      
      switch (message.type) {
        case 'create_room':
          if (hasCreatedRoom) {
            ws.send(JSON.stringify({
              type: 'error',
              message: 'You have already created a room'
            }));
            return;
          }
          
          const roomId = uuidv4().substring(0, 6);
          const options = {};
          
          // Set custom options or use defaults
          if (message.options && message.options.length >= 2) {
            message.options.forEach(option => {
              options[option] = 0;
            });
          } else {
            // Default options if none provided
            options['Cats'] = 0;
            options['Dogs'] = 0;
          }
          
          // Use custom timer (in minutes) or default to 1 minute
          const timerMinutes = message.timerMinutes && message.timerMinutes >= 1 
            ? message.timerMinutes 
            : 1;
          
          // Convert minutes to seconds for internal counting
          const timerDuration = timerMinutes * 60;
          
          const room = {
            question: message.question || 'Choose your favorite',
            options: options,
            voters: new Set(),
            isActive: true,
            winner: null,
            hasEnded: false,
            timerMinutes: timerMinutes,
            timerDuration: timerDuration
          };
          
          rooms.set(roomId, room);
          currentRoomId = roomId;
          
          startTimer(roomId, timerDuration);
          ws.send(JSON.stringify({ 
            type: 'room_created', 
            roomId,
            question: room.question,
            options: room.options,
            isActive: room.isActive,
            timerMinutes: timerMinutes,
            timerDuration: timerDuration
          }));
          console.log(`Room created: ${roomId} with ${timerMinutes} minute timer`);
          hasCreatedRoom = true;
          break;

        case 'join_room':
          const joinRoom = rooms.get(message.roomId);
          if (joinRoom) {
            currentRoomId = message.roomId;
            ws.send(JSON.stringify({
              type: 'room_joined',
              roomId: message.roomId,
              question: joinRoom.question,
              options: joinRoom.options,
              isActive: joinRoom.isActive,
              timeLeft: joinRoom.timeLeft || 0,
              winner: joinRoom.winner,
              hasEnded: joinRoom.hasEnded,
              timerMinutes: joinRoom.timerMinutes,
              timerDuration: joinRoom.timerDuration
            }));
            console.log(`User joined room: ${message.roomId}`);
          } else {
            ws.send(JSON.stringify({
              type: 'error',
              message: 'Room not found'
            }));
          }
          break;

        case 'vote':
          handleVote(message.roomId, message.voter, message.option, ws);
          break;
          
        default:
          console.log('Unknown message type:', message.type);
      }
    } catch (error) {
      console.error('Error parsing message:', error);
    }
  });

  ws.on('close', () => {
    console.log('Client disconnected');
    // Clean up room if it was created by this client and no one is in it
    if (currentRoomId && hasCreatedRoom) {
      const room = rooms.get(currentRoomId);
      if (room && room.voters.size === 0) {
        rooms.delete(currentRoomId);
        if (timers.has(currentRoomId)) {
          clearInterval(timers.get(currentRoomId));
          timers.delete(currentRoomId);
        }
        console.log(`Room ${currentRoomId} deleted due to creator disconnection`);
      }
    }
  });
});

function handleVote(roomId, voter, option, ws) {
  const room = rooms.get(roomId);
  if (!room) {
    ws.send(JSON.stringify({
      type: 'error',
      message: 'Room not found'
    }));
    return;
  }
  
  if (!room.isActive) {
    ws.send(JSON.stringify({
      type: 'error',
      message: 'Voting has ended for this room'
    }));
    return;
  }
  
  if (room.voters.has(voter)) {
    ws.send(JSON.stringify({
      type: 'error',
      message: 'You have already voted'
    }));
    return;
  }

  room.options[option]++;
  room.voters.add(voter);
  
  // Broadcast update to all clients
  wss.clients.forEach(client => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(JSON.stringify({
        type: 'update',
        roomId,
        options: room.options
      }));
    }
  });
  
  console.log(`Vote received in room ${roomId}: ${voter} voted for ${option}`);
}

function determineWinner(options) {
  let maxVotes = 0;
  let winners = [];
  
  for (const [option, votes] of Object.entries(options)) {
    if (votes > maxVotes) {
      maxVotes = votes;
      winners = [option];
    } else if (votes === maxVotes) {
      winners.push(option);
    }
  }
  
  return winners.length === 1 ? winners[0] : `It's a tie between ${winners.join(' and ')}!`;
}

function startTimer(roomId, duration) {
  let timeLeft = duration;
  const room = rooms.get(roomId);
  room.timeLeft = timeLeft;
  
  const timerId = setInterval(() => {
    timeLeft--;
    room.timeLeft = timeLeft;
    
    wss.clients.forEach(client => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(JSON.stringify({
          type: 'timer_update',
          roomId,
          timeLeft
        }));
      }
    });

    if (timeLeft <= 0) {
      room.isActive = false;
      room.hasEnded = true;
      room.winner = determineWinner(room.options);
      clearInterval(timerId);
      timers.delete(roomId);
      
      // Notify all clients that voting has ended
      wss.clients.forEach(client => {
        if (client.readyState === WebSocket.OPEN) {
          client.send(JSON.stringify({
            type: 'voting_ended',
            roomId,
            winner: room.winner,
            options: room.options
          }));
        }
      });
      
      console.log(`Timer ended for room ${roomId}. Winner: ${room.winner}`);
    }
  }, 1000);
  
  timers.set(roomId, timerId);
}