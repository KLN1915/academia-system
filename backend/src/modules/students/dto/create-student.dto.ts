import { IsString, IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateStudentDto {
  @ApiProperty({ example: 'ALU001' })
  @IsString()
  code: string;

  @ApiProperty({ example: 'María' })
  @IsString()
  firstName: string;

  @ApiProperty({ example: 'López' })
  @IsString()
  lastName: string;

  @ApiProperty({ example: '3ro Secundaria' })
  @IsString()
  grade: string;

  @ApiProperty({ example: 'A' })
  @IsString()
  section: string;

  @ApiProperty({ required: false })
  @IsString()
  @IsOptional()
  dni?: string;
}

export class UpdateStudentDto {
  @IsString() @IsOptional() firstName?: string;
  @IsString() @IsOptional() lastName?: string;
  @IsString() @IsOptional() grade?: string;
  @IsString() @IsOptional() section?: string;
  @IsString() @IsOptional() dni?: string;
  @IsOptional() isActive?: boolean;
}
