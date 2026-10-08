import { IsNotEmpty, IsString } from 'class-validator';

export class createProductDto {
  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsString()
  @IsNotEmpty()
  introduction!: string;

  @IsString()
  @IsNotEmpty()
  precautions!: string;

  @IsString()
  @IsNotEmpty()
  verificationDocuments!: string;

  @IsString()
  @IsNotEmpty()
  FromPath!: string;
}

export class getProductSeriesDto {
  @IsString()
  @IsNotEmpty()
  categoryId!: string;
}
