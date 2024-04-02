const net = require('net')

export function socketDemo() {
	console.log(111111)
	// 创建一个 socket 连接到指定的地址和端口
	const socket = net.createConnection({
		host: '192.168.1.21',
		port: 18998,
	})

	// 监听连接成功的事件
	socket.on('connect', () => {
		console.log('Connected to server!')

		// 发送消息到服务器
		socket.write('Hello, server! This is client.')
	})

	// 监听接收到服务器消息的事件
	socket.on('data', data => {
		console.log('Received data from server:', data.toString())
	})

	// 监听连接关闭的事件
	socket.on('close', () => {
		console.log('Connection closed.')
	})

	// 监听连接错误的事件
	socket.on('error', error => {
		console.error('Socket error:', error.message)
	})
}
