import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { Roles } from '../auth/decorators/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { ChatService } from './chat.service';
import { CreateChatDto } from './dto/create-chat.dto';

@ApiTags('对话')
@Controller('chats')
export class ChatController {
  constructor(private chatService: ChatService) {}

  @Post()
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth()
  @ApiOperation({ summary: '发送消息' })
  create(@Body() dto: CreateChatDto) {
    return this.chatService.create(dto);
  }

  @Get()
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: '获取所有消息(管理员)' })
  findAll() {
    return this.chatService.findAll();
  }

  @Get('my')
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth()
  @ApiOperation({ summary: '获取我的聊天记录' })
  findMy(@CurrentUser() user) {
    return this.chatService.findByUserId(user.id);
  }

  @Get('user/:userId')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: '根据用户ID获取聊天记录（管理员）' })
  findByUserId(@Param('userId') userId: string) {
    return this.chatService.findByUserId(userId);
  }

  @Get('session/:userId')
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth()
  @ApiOperation({ summary: '根据用户ID获取会话列表' })
  getUserSessions(@Param('userId') userId: string) {
    console.log(userId);
    return this.chatService.getUserSessions(userId);
  }

  @Get('sessions/:sessionId')
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth()
  @ApiOperation({ summary: '根据会话ID获取聊天记录' })
  getChatBySessionId(@Param('sessionId') sessionId: string) {
    console.log(sessionId);
    return this.chatService.findBySessionId(sessionId);
  }

  @Delete(':id')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: '删除消息（管理员）' })
  delete(@Param('id') id: string) {
    return this.chatService.delete(id);
  }
}
