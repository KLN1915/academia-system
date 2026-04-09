import { IsString, IsNumber, IsOptional, IsArray, ValidateNested, IsDateString, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

export class AnswerKeyItemDto {
  @ApiProperty({ example: 1 })
  @IsNumber()
  questionNumber: number;

  @ApiProperty({ example: 'A' })
  @IsString()
  correctAnswer: string;
}

export class CreateExamDto {
  @ApiProperty({ example: 'Examen Mensual Marzo' })
  @IsString()
  name: string;

  @ApiProperty({ required: false })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({ example: 20 })
  @IsNumber()
  @Min(1)
  totalQuestions: number;

  @ApiProperty({ example: 1 })
  @IsNumber()
  @IsOptional()
  pointsPerQuestion?: number;

  @ApiProperty({ example: 0.25 })
  @IsNumber()
  @IsOptional()
  negativePoints?: number;

  @ApiProperty({ example: 15, description: 'Puntaje mínimo para aprobar' })
  @IsNumber()
  @IsOptional()
  passingScore?: number;

  @ApiProperty({ example: '2026-04-15' })
  @IsDateString()
  date: string;

  @ApiProperty({ type: [AnswerKeyItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AnswerKeyItemDto)
  @IsOptional()
  answerKey?: AnswerKeyItemDto[];
}

export class UpdateExamDto {
  @IsString() @IsOptional() name?: string;
  @IsString() @IsOptional() description?: string;
  @IsOptional() isActive?: boolean;
}
