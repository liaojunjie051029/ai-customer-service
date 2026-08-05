import { IsString, IsIn } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateChatDto {
  @ApiProperty({ example: 'user-uuid-here' })
  @IsString()
  userId!: string;

  @ApiProperty({ example: 'user', enum: ['user', 'assistant', 'system'] })
  @IsString()
  @IsIn(['user', 'assistant', 'system'])
  role!: string;

  @ApiProperty({ example: 'session-uuid-here' })
  @IsString()
  sessionId!: string;

  @ApiProperty({ example: '你们有什么产品？' })
  @IsString()
  content!: string;
}
